import test from 'node:test'
import assert from 'node:assert/strict'
import { porDiaDoMes, valorDia, historico, seguidas } from './dias.js'

const g = (data, valor_c, x = {}) => ({ data, valor_c, fluxo2: 'gasto', estado: 'confirmado', ...x })
test('soma os gastos de cada dia, desconta devoluções e ignora o que já está no extrato', () => {
  const D = porDiaDoMes([g('2026-02-03', -500), g('2026-02-03', 200), g('2026-02-03', -900, { estado: 'no extrato' }), g('2026-02-28', -1000, { impacto_c: -400 }), g('2026-02-28', -700, { fluxo2: 'apostas' }), g('2026-03-01', -100)], '2026-02')
  assert.equal(D.length, 28)
  assert.equal(D[2].v, 300)
  assert.equal(D[27].v, 400)
  assert.equal(D.reduce((s, x) => s + x.v, 0), 700)
})
test('com filtro de entradas ou saídas usa o valor do movimento; levantamentos neutros não contam', () => {
  assert.equal(valorDia(g('2026-02-03', 300, { fluxo2: 'receitas' }), 'in'), 300)
  assert.equal(valorDia(g('2026-02-03', -300, { fluxo2: 'apostas' }), 'apostas'), 300)
  assert.equal(valorDia(g('2026-02-03', -300, { neutro: 'Santander → Dinheiro' }), 'out'), 0)
})
test('histórico e sequência de uma rotina de segunda, quarta e sexta', () => {
  const r = { id: 1, dias: [1, 3, 5], desde: '2026-12-01' } // 28/12/2026 é segunda
  const F = ['2026-12-21', '2026-12-23', '2026-12-25'].map(dia => ({ rotina_id: 1, dia }))
  assert.deepEqual(historico(r, F, '2026-12-28', 4).map(x => x.e), ['feita', 'livre', 'livre', 'hoje'])
  assert.equal(seguidas(r, F, '2026-12-28'), 3)
  assert.equal(seguidas(r, F.slice(0, 2), '2026-12-28'), 0)
})
