import test from 'node:test'
import assert from 'node:assert/strict'
import { reconcile, escondido } from './model.js'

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
