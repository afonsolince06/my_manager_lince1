import test from 'node:test'
import assert from 'node:assert/strict'
import { events, score, monthStatus, limitFor } from './game.js'
const b = { categoria: 'Mobilidade', subcategoria: '', limite_c: 3100, desde: '2026-12' } // 1 €/dia
const r = (data, v, extra = {}) => ({ data, valor_c: v, categoria: 'Mobilidade', subcategoria: 'Uber noite', fluxo2: 'gasto', estado: 'confirmado', ...extra })
test('limite proporcional', () => { assert.equal(limitFor(b, '2026-12-01', '2026-12-07'), 700) })
test('semanas e mês dão pontos', () => {
  const rows = [r('2026-12-02', -500), r('2026-12-09', -900), r('2026-11-30', -9999), r('2026-12-03', -9999, { categoria: 'Lazer' })]
  const ev = events(rows, [b], '2026-12-16')
  const w = ev.filter(e => e.tipo === 'semana').sort((x, y) => x.d.localeCompare(y.d))
  assert.deepEqual(w.map(e => e.pts), [1, -1]) // 5 € em 7 € ok; 9 € em 7 € falhou
  assert.equal(ev.filter(e => e.tipo === 'mes').length, 0)
  const ev2 = events(rows, [b], '2027-01-02')
  assert.ok(ev2.some(e => e.tipo === 'mes' && e.pts === 4)) // 14 € de 31 € -> +3 +1 folga
  assert.ok(ev2.some(e => e.tipo === 'perfeito'))
  const s = score(ev2); assert.ok(s.pontos > 0); assert.equal(s.seq, 2)
})
test('estado do mês', () => {
  const s = monthStatus([r('2026-12-02', -500)], b, '2026-12', '2026-12-05')
  assert.equal(s.gasto, 500); assert.equal(s.ritmo, 500); assert.equal(s.folgaRitmo, 0)
})
