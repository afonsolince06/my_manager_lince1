import test from 'node:test'
import assert from 'node:assert/strict'
import { reconcile } from './model.js'
import { accountSeries, balanceContas, lastCheck, parseSaldo, acertosPendentes, alertaFimMes, contaNoSaldo, revolutComPoupanca } from './balance.js'
const sal = [{ conta: 'Revolut', inicio: '2026-11-01', fim: '2026-11-27', abertura_c: 1000, fecho_c: 1500 }]
const all = [
  { conta: 'Revolut', data: '2026-11-10', valor_c: 700, origem: 'extrato' },
  { conta: 'Revolut', data: '2026-11-20', valor_c: -200, origem: 'extrato' },
  { conta: 'Revolut', data: '2026-11-20', valor_c: -200, origem: 'registo', estado: 'no extrato' },
  { conta: 'Revolut', data: '2026-11-25', valor_c: -999, origem: 'registo', estado: 'sem par' },
  { conta: 'Revolut', data: '2026-12-02', valor_c: -300, origem: 'registo', estado: 'confirmado' }
]
test('saldo dia a dia a partir do extrato e dos registos', () => {
  const s = accountSeries(all, sal, [], 'Revolut', '2026-11-01', '2026-12-03')
  const at = d => s.find(p => p.d === d).v
  assert.equal(at('2026-11-09'), 1000); assert.equal(at('2026-11-10'), 1700); assert.equal(at('2026-11-27'), 1500)
  assert.equal(at('2026-12-02'), 1200); assert.ok(s.find(p => p.d === '2026-12-03').estimado)
})
test('saldo escrito por ti manda e mostra a diferença', () => {
  const reais = [{ id: 1, conta: 'Revolut', quando: '2026-12-03T10:00:00Z', valor_c: 1100 }]
  const s = accountSeries(all, sal, reais, 'Revolut', '2026-12-01', '2026-12-04')
  assert.equal(s[2].v, 1100); assert.equal(s[1].v, 1200); assert.equal(s[0].v, 1500); assert.equal(s[3].v, 1100)
  assert.equal(lastCheck(all, sal, reais, 'Revolut').diff, -100)
})
test('parseSaldo', () => { assert.equal(parseSaldo('1.234,56'), 123456); assert.equal(parseSaldo('0'), 0); assert.equal(parseSaldo('-3,2'), -320); assert.equal(parseSaldo('abc'), null) })
test('registos feitos depois de escreveres o saldo, no mesmo dia, contam', () => {
  const reais = [{ id: 1, conta: 'Revolut', quando: '2026-12-05T10:18:00Z', valor_c: 7142 }]
  const rows = [
    { conta: 'Revolut', data: '2026-12-05', valor_c: 100, origem: 'registo', estado: 'confirmado', criado: '2026-12-05T00:45:00Z' },
    { conta: 'Revolut', data: '2026-12-05', valor_c: 3100, origem: 'registo', estado: 'confirmado', criado: '2026-12-05T20:06:00Z' },
    { conta: 'Revolut', data: '2026-12-06', valor_c: -500, origem: 'registo', estado: 'confirmado', criado: '2026-12-06T12:00:00Z' }
  ]
  const s = accountSeries(rows, [], reais, 'Revolut', '2026-12-04', '2026-12-06')
  assert.deepEqual(s.map(p => p.v), [7142 - 100, 10242, 9742])
})

{
  const reais = [
    { id: 1, conta: 'Santander', quando: '2026-12-05T10:00:00Z', valor_c: 216 },
    { id: 3, conta: 'Santander', quando: '2026-12-14T09:15:00Z', valor_c: 1007, estimado_c: 597 },
    { id: 4, conta: 'Revolut', quando: '2026-12-14T09:15:30Z', valor_c: 7191, estimado_c: 7068 },
    { id: 5, conta: 'Revolut', quando: '2026-12-10T09:00:00Z', valor_c: 100, estimado_c: 100 },
    { id: 6, conta: 'Revolut', quando: '2026-12-11T09:00:00Z', valor_c: 100, estimado_c: 50, revisto_em: '2026-12-12T00:00:00Z' }
  ]
  test('guarda só as diferenças por rever, com o dia', () => {
    const p = acertosPendentes(reais)
    assert.deepEqual(p.map(x => [x.id, x.diff, x.dia]), [[3, 410, '2026-12-14'], [4, 123, '2026-12-14']])
  })
  test('alerta nos últimos 3 dias do mês ou se ficou de um mês anterior', () => {
    const p = acertosPendentes(reais)
    assert.equal(alertaFimMes(p, '2026-12-14'), false)
    assert.equal(alertaFimMes(p, '2026-12-29'), true)
    assert.equal(alertaFimMes(p, '2027-01-03'), true)
    assert.equal(alertaFimMes([], '2026-12-31'), false)
  })
}
test('poupança do Revolut: soma o que lá pões e não conta a dobrar com o extrato', () => {
  const saldos = [{ conta: 'Revolut', inicio: '2026-12-01', fim: '2026-12-02', abertura_c: 10000, fecho_c: 10000 }]
  const reais = [{ id: 1, conta: 'Poupança Revolut', quando: '2026-12-03T10:00:00Z', valor_c: 5000 }]
  const base = { data: '2026-12-04', origem: 'registo', confirmado: true, categoria: 'Poupança & Transferências Internas' }
  const rows = [{ ...base, id: 1, conta: 'Revolut', valor_c: -9000 }, { ...base, id: 2, conta: 'Poupança Revolut', valor_c: 9000 }]
  assert.deepEqual(balanceContas(rows, saldos, []), ['Revolut', 'Poupança Revolut'])
  assert.deepEqual(accountSeries(rows, saldos, reais, 'Poupança Revolut', '2026-12-01', '2026-12-04').map(p => p.v), [0, 0, 5000, 14000])
  assert.equal(accountSeries(rows, saldos, [], 'Poupança Revolut', '2026-12-04', '2026-12-04'), null)
  // o extrato do Revolut traz os dois lados: a poupança registada continua a contar no saldo dela
  const ext = [-9000, 9000].map((v, i) => ({ id: 10 + i, conta: 'Revolut', origem: 'extrato', data: '2026-12-04', valor_c: v, categoria: base.categoria }))
  const R = reconcile([...rows.map(r => ({ ...r })), ...ext]).rows
  assert.deepEqual(R.slice(0, 2).map(r => r.estado), ['no extrato', 'confirmado'])
})
test('extrato: junta até 5 dias depois (Natal) e escolhe a data mais próxima', () => {
  const m = (id, origem, data, conta = 'Santander') => ({ id, origem, data, conta, valor_c: 2000, categoria: 'Receitas', confirmado: true })
  const est = R => Object.fromEntries(reconcile(R).rows.filter(r => r.origem !== 'extrato').map(r => [r.id, r.par?.id ?? r.estado]))
  assert.deepEqual(est([m(1, 'registo', '2026-12-23'), m(10, 'extrato', '2026-12-28')]), { 1: 10 })
  assert.deepEqual(est([m(1, 'registo', '2026-12-22'), m(10, 'extrato', '2026-12-28')]), { 1: 'sem par' })
  assert.deepEqual(est([m(1, 'registo', '2026-12-24'), m(11, 'extrato', '2026-12-28'), m(10, 'extrato', '2026-12-24')]), { 1: 10 })
  assert.deepEqual(est([m(1, 'registo', '2026-12-24', 'Poupança Santander'), m(10, 'extrato', '2026-12-24')]), { 1: 'confirmado' })
})
test('poupanças e dinheiro vivo ficam fora do saldo das contas', () => {
  assert.deepEqual(['Santander', 'Poupança Santander', 'Revolut', 'Poupança Revolut', 'Dinheiro'].filter(contaNoSaldo), ['Santander', 'Revolut'])
})
test('entre o extrato e o saldo escrito do Revolut a poupança não conta a dobrar', () => {
  const saldos = [{ conta: 'Revolut', inicio: '2026-11-01', fim: '2026-11-27', abertura_c: 30000, fecho_c: 30000 }]
  const reais = [{ id: 1, conta: 'Revolut', quando: '2026-12-05T10:00:00Z', valor_c: 5000 }, { id: 2, conta: 'Poupança Revolut', quando: '2026-12-10T10:00:00Z', valor_c: 25000 }]
  const v = c => accountSeries([], saldos, reais, c, '2026-12-04', '2026-12-05').map(p => p.v)
  assert.deepEqual(v('Revolut'), [30000, 5000]); assert.deepEqual(v('Poupança Revolut'), [0, 25000])
})
test('o Revolut inclui a poupança até escreveres o saldo depois do extrato', () => {
  const saldos = [{ conta: 'Revolut', inicio: '2026-11-01', fim: '2026-11-27' }]
  const reais = [{ conta: 'Revolut', quando: '2026-12-05T10:00:00Z' }]
  assert.deepEqual(['2026-11-10', '2026-12-01', '2026-12-05'].map(d => revolutComPoupanca(saldos, reais, d)), [true, true, false])
  assert.equal(revolutComPoupanca([], reais, '2026-12-01'), false)
})
