import test from 'node:test'
import assert from 'node:assert/strict'
import { durMin, parseDur, fmtDur, resumo, seguidos, janela } from './sleep.js'

test('duração passa a meia-noite', () => {
  assert.equal(durMin('23:30', '07:15'), 465)
  assert.equal(durMin('01:00', '09:00'), 480)
  assert.equal(durMin('14:00', '15:30'), 90)
  assert.equal(durMin('', '07:00'), null)
})
test('escrever horas à mão', () => {
  assert.equal(parseDur('7h30'), 450); assert.equal(parseDur('7:30'), 450); assert.equal(parseDur('7,5'), 450)
  assert.equal(parseDur('8'), 480); assert.equal(parseDur('6h'), 360); assert.equal(parseDur('420m'), 420)
  assert.equal(parseDur('abc'), null)
  assert.equal(fmtDur(450), '7h30'); assert.equal(fmtDur(480), '8h')
})
const rows = [
  { dia: '2026-12-12', deitar: '23:30', acordar: '07:30', minutos: 480, qualidade: 4 },
  { dia: '2026-12-13', deitar: '01:30', acordar: '07:30', minutos: 360, qualidade: 2 },
  { dia: '2026-12-14', deitar: '00:30', acordar: '08:00', minutos: 450, qualidade: null }
]
test('resumo da semana', () => {
  const r = resumo(rows, '2026-12-14', 7)
  assert.equal(r.dias, 3); assert.equal(r.media, 430); assert.equal(r.naMeta, 1)
  assert.equal(r.divida, 0 + 120 + 30); assert.equal(r.qualidade, 3)
  assert.equal(r.deitar, '00:30'); assert.equal(r.desvio, 40)
  assert.equal(r.melhor.dia, '2026-12-12'); assert.equal(r.pior.dia, '2026-12-13')
  assert.equal(janela(rows, '2026-12-14', 7).length, 7)
})
test('dias seguidos', () => {
  assert.equal(seguidos(rows, '2026-12-14'), 3)
  assert.equal(seguidos(rows, '2026-12-15'), 3)
  assert.equal(seguidos(rows, '2026-12-16'), 0)
})
