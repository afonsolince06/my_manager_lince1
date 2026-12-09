import test from 'node:test'
import assert from 'node:assert/strict'
import { play, missoesDoDia, INICIO } from './rpg.js'
import { lifeEvents } from './life.js'
const rot = [{ id: 1, titulo: 'Ler', dias: [0, 1, 2, 3, 4, 5, 6], pontos: 1, ativo: true, desde: INICIO }]
const days = n => Array.from({ length: n }, (_, i) => { const d = new Date(INICIO + 'T12:00'); d.setDate(d.getDate() + i); return d.toISOString().slice(0, 10) })
test('missões são sempre 3 e as rotinas entram quando há', () => {
  for (const d of days(20)) { const m = missoesDoDia(d, true); assert.equal(m.length, 3); assert.equal(m[0], 'rotinas'); assert.equal(new Set(m).size, 3) }
  assert.ok(!missoesDoDia(INICIO, false).includes('rotinas'))
})
test('combo, corações e KO', () => {
  const D = days(10); const hoje = D[9]
  // 3 dias perfeitos, depois 6 falhados
  const feitos = D.slice(0, 3).map(dia => ({ rotina_id: 1, dia }))
  const base = lifeEvents([], rot, feitos, hoje)
  const g = play({ base, rows: [], tarefas: [], rotinas: rot, feitos, hoje, agora: new Date(hoje + 'T10:00') })
  assert.ok(g.ev.some(e => e.tipo === 'combo' && e.pts === 5))
  assert.ok(g.conquistas.find(c => c.id === 'seq3').quando)
  assert.ok(g.ev.some(e => e.tipo === 'ko'))
  assert.equal(g.seq, 0)
  assert.ok(g.coracoes >= 1 && g.coracoes <= 5)
})
test('moedas gastas na loja descontam', () => {
  const D = days(2); const feitos = [{ rotina_id: 1, dia: D[0] }]
  const base = lifeEvents([], rot, feitos, D[1])
  const g = play({ base, rows: [], tarefas: [], rotinas: rot, feitos, resgates: [{ custo: 3, titulo: 'x', quando: D[1] + 'T10:00:00Z' }], hoje: D[1] })
  assert.equal(g.moedas, g.ganhas - 3)
})
