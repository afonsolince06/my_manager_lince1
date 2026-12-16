import test from 'node:test'
import assert from 'node:assert/strict'
import { dayScore, porDia, prazos, renovacoes, planDay, budgetsSemDuplicar, aSeguir } from './hub.js'
import { parseNote, toggleLine, checkCount } from './notes.js'

const rot = { id: 1, ativo: true, desde: '2026-12-01', dias: [0, 1, 2, 3, 4, 5, 6] }
test('pontuação junta rotinas, tarefas e gasto', () => {
  const r = dayScore({ d: '2026-12-16', rotinas: [rot], feitos: [{ rotina_id: 1, dia: '2026-12-16' }], tarefas: [{ data: '2026-12-16', feito: true }, { data: '2026-12-16', feito: false }, { data: '2026-12-16', feito: false, estado: 'cancelada' }], rows: [{ data: '2026-12-16', fluxo2: 'gasto', valor_c: -2000 }], limiteDiaC: 1000 })
  assert.equal(r.score, Math.round((1 + 0.5 + 0.5) / 3 * 100))
  assert.equal(dayScore({ d: '2026-12-16', rotinas: [], feitos: [], tarefas: [], rows: [], limiteDiaC: 0 }).score, null)
})
test('orçamentos não contam a dobrar', () => {
  const bs = budgetsSemDuplicar([{ categoria: 'Mobilidade', subcategoria: '', limite_c: 100 }, { categoria: 'Mobilidade', subcategoria: 'TVDE noite', limite_c: 50 }, { categoria: 'Lazer', subcategoria: 'Saídas', limite_c: 30 }], '2026-12')
  assert.equal(bs.length, 2)
})
test('podes gastar por dia', () => {
  const b = [{ categoria: 'Lazer', subcategoria: '', limite_c: 3100, desde: '2026-12' }]
  const rows = [{ data: '2026-12-01', fluxo2: 'gasto', categoria: 'Lazer', valor_c: -1000 }, { data: '2026-12-16', fluxo2: 'gasto', categoria: 'Lazer', valor_c: -100 }]
  const p = porDia(rows, b, '2026-12-16')
  assert.equal(p.dias, 16); assert.equal(p.diaC, Math.floor(2100 / 16)); assert.equal(p.hojeC, 100)
})
test('prazos e renovações', () => {
  const P = prazos([{ id: 1, titulo: 'Exame', tipo: 'exame', data: '2026-12-20' }, { id: 2, titulo: 'x', tipo: '', data: '2026-12-18' }], [{ id: 3, nome: 'Projeto BD', prazo: '2026-12-17', estado: 'em_curso' }], '2026-12-16')
  assert.deepEqual(P.map(p => p.faltam), [1, 4])
  const R = renovacoes([{ categoria: 'Subscrições', subcategoria: 'Fitness Up', data: '2026-11-13', valor_c: -1760 }, { categoria: 'Subscrições', subcategoria: 'Fitness Up', data: '2026-11-27', valor_c: -1760 }, { categoria: 'Subscrições', subcategoria: 'Claude Pro', data: '2026-11-19', valor_c: -2214 }], '2026-12-16')
  assert.deepEqual(R.map(r => [r.nome, r.data]), [['Claude Pro', '2026-12-19']])
  assert.ok(renovacoes([{ categoria: 'Subscrições', subcategoria: 'Fitness Up', data: '2026-11-13', valor_c: -1760 }, { categoria: 'Subscrições', subcategoria: 'Fitness Up', data: '2026-11-27', valor_c: -1760 }], '2026-12-08').some(r => r.data === '2026-12-11'))
})
test('plano do dia encaixa tarefas nos buracos', () => {
  const p = planDay({ eventos: [{ ini: 600, fim: 720, titulo: 'Aula' }], tarefas: [{ id: 1, titulo: 'A', data: '2026-12-16', prioridade: 1 }, { id: 2, titulo: 'B', data: '2026-12-15', prioridade: 3 }, { id: 3, titulo: 'C', data: '2026-12-16', hora: '14:00' }], hoje: '2026-12-16', agoraMin: 540 })
  assert.deepEqual(p.blocos.map(b => [b.h, b.titulo]), [['09:00', 'B'], ['10:00', 'Aula'], ['12:00', 'A'], ['14:00', 'C']])
})
test('a seguir', () => {
  const s = aSeguir({ eventos: [{ dia: '2026-12-16', ini: 900, fim: 960, titulo: 'Reunião JDC' }], tarefas: [{ id: 1, titulo: 'T', data: '2026-12-16', hora: '13:00' }], hoje: '2026-12-16', agoraMin: 600 })
  assert.deepEqual(s.hoje.map(x => x.titulo), ['T', 'Reunião JDC'])
})
test('notas com checklist', () => {
  const n = '# Plano\n- [ ] Ler\n- [x] Escrever\ntexto'
  assert.deepEqual(parseNote(n).map(x => x.t), ['h', 'check', 'check', 'p'])
  assert.equal(toggleLine(n, 1).split('\n')[1], '- [x] Ler')
  assert.deepEqual(checkCount(n), { feitas: 1, total: 2 })
})
import { intent } from './assist.js'
test('intenções do assistente', () => {
  assert.equal(intent('Planeia o meu dia'), 'plano')
  assert.equal(intent('resumo da semana'), 'semana')
  assert.equal(intent('Em que me devo focar hoje?'), 'foco')
  assert.equal(intent('próximos exames'), 'prazos')
  assert.equal(intent('Quanto gastei em Uber este mês?'), null)
  assert.equal(intent('Uber 7,40 noite'), null)
})
import { porArea, semanaAneis, transitadas } from './hub.js'
test('planner: por área, semana e transitadas', () => {
  const T = [{ id: 1, area: 'JDC', data: '2026-12-16', feito: true, feito_em: '2026-12-16T10:00:00Z' }, { id: 2, area: 'JDC', data: '2026-12-15', feito: false }, { id: 3, area: 'Pessoal', data: '2026-12-20', feito: false }]
  const a = porArea(T, [{ id: 'JDC' }, { id: 'Pessoal' }], '2026-12-16')
  assert.deepEqual(a.map(x => [x.feitas, x.total]), [[1, 2], [0, 0]])
  const s = semanaAneis({ tarefas: T, rotinas: [], feitos: [], rows: [], limiteDiaC: 0 }, '2026-12-16')
  assert.equal(s[0].d, '2026-12-14'); assert.equal(s[6].n, 1); assert.equal(s[2].score, 100)
  assert.deepEqual(transitadas(T, '2026-12-16').map(t => t.id), [2])
})
