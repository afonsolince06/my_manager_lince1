import test from 'node:test'
import assert from 'node:assert/strict'
import { frequentes, paraCSV } from './frequentes.js'
import { porMes, previsao } from './dias.js'

const r = (id, data, descricao, valor_c, x = {}) => ({ id, data, descricao, valor_c, fluxo2: 'gasto', categoria: 'Alimentação', subcategoria: '', conta: 'Santander', pessoa: '', estado: 'confirmado', ...x })

test('frequentes: conta repetidos e fica com o valor mais recente', () => {
  const F = frequentes([r(1, '2026-12-01', 'Café', -80), r(2, '2026-12-20', 'café', -90), r(3, '2026-12-10', 'Livro', -1500)], '2026-12-28')
  assert.equal(F.length, 1); assert.equal(F[0].v, 90); assert.equal(F[0].n, 2)
})
test('frequentes: ignora entradas, amigos, repetidos do extrato e o que é antigo', () => {
  const F = frequentes([
    r(1, '2026-12-01', 'A', 80), r(2, '2026-12-02', 'A', 80), r(3, '2026-12-01', 'B', -80, { pessoa: 'X' }), r(4, '2026-12-02', 'B', -80, { pessoa: 'X' }),
    r(5, '2026-12-01', 'C', -80), r(6, '2026-12-01', 'C', -80, { estado: 'no extrato' }), r(7, '2026-08-01', 'D', -80), r(8, '2026-08-02', 'D', -80)], '2026-12-28')
  assert.deepEqual(F, [])
})
test('CSV: vírgula nos cêntimos, aspas a dobrar e sem fórmulas', () => {
  const L = paraCSV([r(1, '2026-12-01', 'Café "bom"', -1250), r(2, '2026-12-02', '=1+1', 500)]).split('\r\n')
  assert.match(L[1], /^2026-12-02;"'=1\+1";5,00;/); assert.match(L[2], /^2026-12-01;"Café ""bom""";-12,50;/)
})
test('porMes: soma os gastos de cada mês, do mais antigo para o mais recente', () => {
  const M = porMes([r(1, '2026-11-03', 'a', -100), r(2, '2026-12-03', 'b', -250), r(3, '2026-12-04', 'c', -50)], ['2026-12', '2026-11'])
  assert.deepEqual(M.map(x => [x.m, x.v, x.n]), [['2026-11', 100, 1], ['2026-12', 300, 2]])
})
test('previsao: ritmo diário sem contar as subscrições a dobrar', () => {
  const R = [r(1, '2026-12-01', 'a', -10000), r(2, '2026-12-04', 'Ginásio', -2000, { categoria: 'Subscrições' })]
  assert.equal(previsao(R, '2026-12', '2026-12-10').total, 12000 + 1000 * 21)
  assert.equal(previsao(R, '2026-12', '2026-12-05'), null) // poucos dias
  assert.equal(previsao(R, '2026-12', '2026-12-31'), null) // o mês acabou
  assert.equal(previsao(R, '2026-11', '2026-12-10'), null)
})
