import test from 'node:test'
import assert from 'node:assert/strict'
import { resumo } from './widget.js'

const mov = (id, data, valor_c, categoria, extra = {}) => ({ id, data, valor_c, categoria, subcategoria: '', conta: 'Revolut', origem: 'registo', confirmado: true, criado: data + 'T12:00:00Z', ...extra })
const base = {
  movimentos: [
    mov(1, '2026-12-16', -840, 'Alimentação'), mov(2, '2026-12-16', -500, 'Apostas & Jogo'), mov(3, '2026-12-02', -2000, 'Lazer'),
    mov(4, '2026-11-10', -1000, 'Lazer'), mov(5, '2026-11-28', -9999, 'Lazer'), mov(6, '2026-12-16', -3000, 'Poupança & Transferências Internas')
  ],
  saldos: [], reais: [{ id: 1, conta: 'Revolut', quando: '2026-12-15T10:00:00Z', valor_c: 10000 }], orcamentos: [], projetos: [], feitos: [],
  tarefas: [
    { id: 1, titulo: 'Com hora', data: '2026-12-16', hora: '18:00', area: 'JDC', feito: false },
    { id: 2, titulo: 'Atrasada', data: '2026-12-14', area: 'Pessoal', feito: false },
    { id: 3, titulo: 'Feita', data: '2026-12-16', feito: true, feito_em: '2026-12-16T10:00:00Z' },
    { id: 4, titulo: 'Sem data', data: null, feito: false }
  ],
  rotinas: [{ id: 1, titulo: 'Ler', ativo: true, desde: '2026-12-01', dias: [0, 1, 2, 3, 4, 5, 6] }]
}
const em = (h, dia = 16) => new Date(2026, 11, dia, h, 0)

test('widget: gasto de hoje e do mês sem apostas nem entre contas, e o mês anterior só até ao mesmo dia', () => {
  const r = resumo(base, [], em(15))
  assert.equal(r.gastoHoje, 840); assert.equal(r.gastoMes, 2840); assert.equal(r.gastoAntes, 1000)
  assert.equal(r.mes, 'Dezembro'); assert.equal(r.mesAntes, 'nov')
  assert.equal(r.saldo, 10000 - 840 - 500 - 3000)
})
test('widget: por fazer junta tarefas e rotinas; a seguir põe primeiro o que tem hora', () => {
  const r = resumo(base, [{ dia: '2026-12-16', ini: 16 * 60, fim: 17 * 60, titulo: 'Aula' }], em(15))
  assert.equal(r.porFazer, 3)
  assert.deepEqual(r.seguir.map(x => [x.h, x.t]), [['16:00', 'Aula'], ['18:00', 'Com hora'], ['há 2 d', 'Atrasada'], ['rotina', 'Ler']])
  assert.equal(r.semana.length, 7); assert.equal(r.semana.find(x => x.hoje).dia, 16)
})
test('widget: à 1h as tarefas ainda são do dia anterior, mas o dinheiro já é do dia novo', () => {
  const r = resumo(base, [], em(1, 17))
  assert.equal(r.gastoHoje, 0); assert.equal(r.data, '16 de dezembro'); assert.equal(r.porFazer, 3)
})
test('widget: saldo por conta e dos últimos 7 dias, e agenda de três dias com tarefas com hora', () => {
  const r = resumo(base, [{ dia: '2026-12-17', ini: 540, fim: 600, titulo: 'Aula' }, { dia: '2026-12-18', ini: 0, fim: 1440, titulo: 'Feriado', allDay: true }], em(15))
  assert.deepEqual(r.contas, [{ nome: 'Revolut', v: 5660 }]); assert.equal(r.saldos7.length, 8); assert.equal(r.saldos7[7], r.saldo); assert.equal(r.saldos7[6], 10000)
  assert.deepEqual(r.agenda.map(x => [x.nome, x.ev.map(e => e.t), x.todo]), [['Qua 16', ['Com hora'], []], ['Qui 17', ['Aula'], []], ['Sex 18', [], ['Feriado']]])
  assert.deepEqual(r.rotinas, ['Ler'])
})
