import test from 'node:test'
import assert from 'node:assert/strict'
import { reconcile, escondido, parDe, juntarPares } from './model.js'

const INT = 'Poupança & Transferências Internas'
test('dinheiro vivo não se confunde com um movimento do extrato do mesmo valor', () => {
  const { rows } = reconcile([
    { id: 1, conta: 'Dinheiro', data: '2026-11-10', valor_c: -1500, categoria: 'Lazer', origem: 'registo', confirmado: true },
    { id: 2, conta: 'Santander', data: '2026-11-10', valor_c: -1500, categoria: 'Alimentação', origem: 'extrato' }
  ])
  assert.equal(rows[0].estado, 'confirmado')
  assert.equal(rows[0].par, null)
})
test('levantamento: a entrada em dinheiro aparece em Tudo, a saída do banco fica em Entre contas', () => {
  const cash = { conta: 'Dinheiro', categoria: INT, fluxo2: 'interno', valor_c: 2000 }
  const banco = { ...cash, conta: 'Santander', valor_c: -2000 }
  assert.equal(escondido(cash), false)
  assert.equal(escondido(banco), true)
  assert.equal(escondido(cash, { filtro: 'in' }), true) // com todas as contas, levantar não é uma entrada
  assert.equal(escondido(cash, { filtro: 'in', conta: 'Dinheiro' }), false)
  for (const r of [cash, banco]) { assert.equal(escondido(r, { filtro: 'interno' }), false); assert.equal(escondido(r, { categoria: INT }), false) }
  assert.equal(escondido({ conta: 'Dinheiro', categoria: 'Lazer', fluxo2: 'gasto' }), false)
})
test('com uma conta escolhida vê-se o que saiu dela; em Todas, um só movimento sem sinal', () => {
  const b = { categoria: INT, fluxo2: 'interno', origem: 'registo', data: '2026-12-19', texto_original: 'levantei 20' }
  const t = ['2026-12-19T10:00:00.1Z', '2026-12-19T10:00:00.2Z', '2026-12-19T10:00:05.1Z', '2026-12-19T10:00:05.2Z']
  const all = [0, 1, 2, 3].map(i => ({ ...b, id: i + 1, criado: t[i], conta: i % 2 ? 'Dinheiro' : 'Santander', valor_c: i % 2 ? 2000 : -2000 }))
  assert.equal(escondido(all[0], { conta: 'Santander' }), false)
  assert.equal(escondido({ ...all[0], conta: 'Revolut', subcategoria: 'Pocket' }, { conta: 'Revolut' }), true)
  assert.deepEqual(all.map(r => parDe(r, all).id), [2, 1, 4, 3]) // dois levantamentos iguais não se trocam
  assert.deepEqual(juntarPares(all, all).map(r => [r.id, r.neutro]), [[1, 'Santander → Dinheiro'], [3, 'Santander → Dinheiro']])
  assert.deepEqual(juntarPares([all[1]], all).map(r => [r.id, r.neutro]), [[2, 'Santander → Dinheiro']]) // só uma metade à vista
  const gasto = { id: 9, categoria: 'Lazer', origem: 'registo', conta: 'Dinheiro', valor_c: -500 }
  assert.deepEqual(juntarPares([gasto], all), [gasto])
})
