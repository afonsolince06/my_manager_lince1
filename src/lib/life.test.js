import test from 'node:test'
import assert from 'node:assert/strict'
import { lifeEvents, rotinaSeq } from './life.js'
const rot = [{ id: 1, titulo: 'Ginásio', dias: [1, 3, 5], pontos: 1, ativo: true, desde: '2026-11-30' }, { id: 2, titulo: 'Ler', dias: [0, 1, 2, 3, 4, 5, 6], pontos: 1, ativo: true, desde: '2026-12-03' }]
const feitos = [{ rotina_id: 2, dia: '2026-12-03' }, { rotina_id: 2, dia: '2026-12-04' }, { rotina_id: 1, dia: '2026-12-04' }, { rotina_id: 2, dia: '2026-12-05' }]
test('rotinas e tarefas dão pontos', () => {
  const ev = lifeEvents([{ titulo: 'Relatório', feito: true, feito_em: '2026-12-05T10:00:00Z', pontos: 2 }, { titulo: 'Email', feito: false, data: '2026-12-03', pontos: 1 }], rot, feitos, '2026-12-05')
  const tot = ev.reduce((s, e) => s + e.pts, 0)
  // seg 30/11 falhou ginásio (−1), qua 2/12 falhou (−1), qui 3 ler +1 + perfeito +2, sex 4 ginásio+ler +2 + perfeito +2, sáb 5 ler +1 + perfeito +2, tarefa +2, atrasada −1
  assert.equal(tot, -1 - 1 + 1 + 2 + 2 + 2 + 1 + 2 + 2 - 1)
  assert.equal(rotinaSeq(rot, feitos, '2026-12-05'), 3)
})
import { diaDe } from './format.js'
test('o dia muda às 2 da manhã', () => {
  assert.equal(diaDe(new Date(2026, 11, 6, 1, 30)), '2026-12-05')
  assert.equal(diaDe(new Date(2026, 11, 6, 2, 0)), '2026-12-06')
})
