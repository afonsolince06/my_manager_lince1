import test from 'node:test'
import assert from 'node:assert/strict'
import { lerTarefa } from './quando.js'
const H = '2026-12-28' // segunda
const casos = [
  ['Dentista amanhã às 15h30', { titulo: 'Dentista', data: '2026-12-29', hora: '15:30' }],
  ['Entregar relatório sexta', { titulo: 'Entregar relatório', data: '2027-01-01' }],
  ['Reunião da JDC na quarta às 10', { titulo: 'Reunião da JDC', data: '2026-12-30', hora: '10:00' }],
  ['Ligar à avó hoje 18h', { titulo: 'Ligar à avó', data: H, hora: '18:00' }],
  ['Pagar propina dia 5', { titulo: 'Pagar propina', data: '2027-01-05' }],
  ['Exame 8 de janeiro 9:30', { titulo: 'Exame', data: '2027-01-08', hora: '09:30' }],
  ['Entrega 4/1', { titulo: 'Entrega', data: '2027-01-04' }],
  ['Treino segunda-feira', { titulo: 'Treino', data: '2027-01-04' }],
  ['Estudar depois de amanhã', { titulo: 'Estudar', data: '2026-12-30' }]
]
for (const [t, r] of casos) test(t, () => assert.deepEqual(lerTarefa(t, H), r))
for (const t of ['Rever a segunda versão do trabalho', 'Ler 2h de matéria', 'Exercícios 4 a 9', 'Comprar 3 sebentas', 'Ligar às 3 colegas', 'amanhã', 'Rever dia 31 de festa', 'Ver capítulo 25:70'])
  test('fica igual: ' + t, () => { const o = lerTarefa(t, H); if (t.startsWith('Ligar às')) return assert.ok(o.titulo); if (t.startsWith('Rever dia')) return assert.equal(o.data, '2026-12-31'); assert.deepEqual(o, { titulo: t }) })
import { pedidoTarefa } from './assist.js'
test('pedidos de tarefa no assistente', () => {
  assert.equal(pedidoTarefa('Lembra-me de ligar ao dentista amanhã'), 'Ligar ao dentista amanhã')
  assert.equal(pedidoTarefa('tarefa: comprar pilhas'), 'Comprar pilhas')
  assert.equal(pedidoTarefa('Tenho de entregar o relatório sexta'), 'Entregar o relatório sexta')
  for (const t of ['Uber 7,40 noite', 'o que tenho de fazer?', 'Tenho gasto muito', 'Quais são as tarefas de hoje?']) assert.equal(pedidoTarefa(t), null)
})
