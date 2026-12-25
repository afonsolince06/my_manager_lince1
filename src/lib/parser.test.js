import test from 'node:test'
import assert from 'node:assert/strict'
import { parse, patch, words2num, parseQuestion, isCorrection } from './parser.js'
const now = new Date('2026-12-04T20:00:00')
const P = { pessoas: ['Ana', 'Miguel H.', 'Henrique', 'Mota'] }
const pick = (t, ctx = P) => { const o = parse(t, ctx, now); return [o.val, o.io, o.cat, o.sub || '', o.desc, o.who || '', o.d] }
test('valores por extenso', () => {
  assert.equal(words2num('doze e cinquenta no continente'), '12,50')
  assert.equal(words2num('cento e vinte e cinco euros voo'), '125')
  assert.equal(words2num('um bar com amigos'), '')
})
test('despesas simples', () => {

  const u = parse('Uber 7,40 noite', P, now); assert.equal(u.sub, 'TVDE noite'); assert.equal(u.io, 'out')
  const c = parse('café 1,20 ontem na saudades', P, now); assert.equal(c.val, '1,20'); assert.equal(c.cat, 'Alimentação'); assert.equal(c.d, '2026-12-03'); assert.equal(c.desc, 'Café Saudade')
  const b = parse('gastei dois euros no bar da MS', P, now); assert.equal(b.val, '2'); assert.equal(b.cat, 'Alimentação'); assert.equal(b.sub, 'Refeições IMS'); assert.equal(b.desc, 'Bar IMS')
})
test('entrada é dinheiro recebido', () => {
  const e = parse('entrada 120 mesada', P, now); assert.equal(e.io, 'in'); assert.equal(e.cat, 'Receitas'); assert.equal(e.desc, 'Mesada')
  const e2 = parse('entrada de 15 euros', P, now); assert.equal(e2.io, 'in'); assert.equal(e2.val, '15')
  const h = parse('o Henrique mandou-me 1 euro', P, now); assert.equal(h.io, 'in'); assert.equal(h.who, 'Henrique')
})
test('amigos com categoria', () => {
  const a = parse('recebi 6 da Ana do jantar', P, now); assert.equal(a.io, 'in'); assert.equal(a.who, 'Ana'); assert.equal(a.cat, 'Alimentação')
  const m = parse('mandei 3,72 ao Mota do uber', P, now); assert.equal(m.io, 'out'); assert.equal(m.who, 'Mota'); assert.equal(m.cat, 'Mobilidade')
  const r = parse('Recebi seis euros das despesas que eu fiz no bar IM S', P, now); assert.equal(r.io, 'in'); assert.equal(r.val, '6'); assert.equal(r.desc, 'Reembolso Bar IMS')
  const x = parse('mandei 5 à Ana', P, now); assert.equal(x.cat, 'Transferências & Grupo'); assert.equal(x.desc, 'Para Ana')
})
test('correções', () => {
  const base = parse('Uber 7,40', P, now)
  assert.equal(patch('afinal foram 10', base, P, now).val, '10')
  assert.equal(patch('é entrada', base, P, now).io, 'in')
  assert.equal(patch('foi à noite', base, P, now).sub, 'TVDE noite')
  assert.equal(patch('foi de dia', base, P, now).sub, 'TVDE dia')
  assert.equal(parse('Bolt 5 noite', P, now).sub, 'TVDE noite'); assert.equal(patch('põe em Bolt noite', base, P, now).sub, 'TVDE noite')
  assert.equal(patch('foi ontem', base, P, now).d, '2026-12-03')
  assert.equal(patch('põe em lazer', base, P, now).cat, 'Lazer')
  assert.ok(isCorrection('afinal foram 10', base)); assert.ok(!isCorrection('entrada 20 mesada', base)); assert.ok(isCorrection('é entrada', base)); assert.ok(!isCorrection('quanto gastei em uber?', base))
})
test('perguntas', () => {
  const q = parseQuestion('Quanto gastei em Uber este mês?', now); assert.deepEqual(q.terms, ['uber']); assert.equal(q.from, '2026-12-01')
  assert.equal(parseQuestion('qual o saldo das apostas', now).kind, 'apostas')
  const n = parseQuestion('quanto gastei em refeições em novembro', now); assert.equal(n.from, '2026-11-01'); assert.equal(n.to, '2026-11-30')
})
test('apostas por conta de amigo', () => {
  const h = parse('Entrada 1€ Henrique apostas', P, now); assert.equal(h.io, 'in'); assert.equal(h.cat, 'Apostas & Jogo'); assert.equal(h.sub, 'Por conta de amigo'); assert.equal(h.who, 'Henrique')
  const d = parse('o Henrique mandou 1 euro para apostar na betclic', P, now); assert.equal(d.sub, 'Por conta de amigo'); assert.equal(d.io, 'in')
  const e = parse('mandei 2 à Ana da aposta entre amigos', P, now); assert.equal(e.sub, 'Entre amigos'); assert.equal(e.io, 'out')
  assert.equal(parse('betclic 5', P, now).sub, 'Betclic')
})
test('subscrições e refeições IMS', () => {
  const P2 = { pessoas: ['Lara', 'Ana'] }
  const f = parse('fitness up 17,60', P2, now); assert.equal(f.cat, 'Subscrições'); assert.equal(f.sub, 'Fitness Up')
  assert.equal(parse('claude pro 22,14', P2, now).sub, 'Claude Pro')
  const l = parse('mandei 3,29 à Lara', P2, now); assert.equal(l.cat, 'Subscrições'); assert.equal(l.sub, 'ChatGPT'); assert.equal(l.who, 'Lara')
  const g = parse('mandei 3,29 à Lara do chatgpt', P2, now); assert.equal(g.sub, 'ChatGPT')
  const c = parse('almoço na cantina da IMS 4,50', P2, now); assert.equal(c.cat, 'Alimentação'); assert.equal(c.sub, 'Refeições IMS')
})
test('amigo que devolve fica na categoria', () => {
  const m = parse('Recebi 7.5 do Miguel Homem pq eu paguei a prova dele de corrida em conjunto com a minha', { pessoas: ['Miguel H.'] }, now)
  assert.equal(m.io, 'in'); assert.equal(m.cat, 'Desporto'); assert.equal(m.sub, 'Provas'); assert.equal(m.who, 'Miguel H.')
})
test('amigo pagou por mim: conta na categoria do que comi', () => {
  const c = parse('Churros 1,67 € MB Way para o Gui', { pessoas: ['Gui'] }, now)
  assert.equal(c.cat, 'Alimentação'); assert.equal(c.who, 'Gui'); assert.equal(c.io, 'out'); assert.equal(c.acc, 'MB Way')
})
test('entre contas: de onde para onde', () => {
  const a = parse('Entre contas, Revolut Santander 20', P, now); assert.equal(a.cat, 'Poupança & Transferências Internas'); assert.equal(a.acc, 'Revolut'); assert.equal(a.to, 'Santander'); assert.equal(a.desc, 'Revolut → Santander'); assert.equal(a.val, '20')
  const b = parse('20 do Santander para o Revolut', P, now); assert.equal(b.acc, 'Santander'); assert.equal(b.to, 'Revolut')
  const c = parse('para o Santander 15 do Revolut', P, now); assert.equal(c.acc, 'Revolut'); assert.equal(c.to, 'Santander')
  const d = parse('transferi 50 para o Revolut', P, now); assert.equal(d.acc, 'Santander'); assert.equal(d.to, 'Revolut')
  const e = parse('levantei 20 no multibanco', P, now); assert.equal(e.acc, 'Santander'); assert.equal(e.to, 'Dinheiro')
  assert.equal(parse('transferi 10 para a Ana do Revolut', P, now).cat, 'Transferências & Grupo')
  assert.equal(parse('MB Way 5 Ana Santander', P, now).cat, 'Transferências & Grupo')
  const f = patch('afinal foi para o dinheiro', a, P, now); assert.equal(f.acc, 'Revolut'); assert.equal(f.to, 'Dinheiro'); assert.equal(f.desc, 'Revolut → Dinheiro')
  const g = patch('é ao contrário', a, P, now); assert.equal(g.acc, 'Santander'); assert.equal(g.to, 'Revolut')
})
test('poupança do Revolut: põe e tira', () => {
  const de = t => { const o = parse(t, P, now); assert.equal(o.val, '90', t); return [o.acc, o.to] }
  const poe = ['Revolut', 'Poupança Revolut'], tira = ['Poupança Revolut', 'Revolut']
  for (const t of ['90 do Revolut para a poupança', 'Revolut poupança 90', 'Poupança Revolut 90', 'meti 90 na poupança', 'poupança 90', 'passei 90 para a minha poupança', 'passei 90 para a poupança do Revolut', 'do Revolut principal para a poupança 90', 'pus 90 do Revolut no pocket']) assert.deepEqual(de(t), poe, t)
  for (const t of ['tirei 90 da poupança', 'tirei 90 da minha poupança', '90 da poupança para o Revolut', 'poupança para Revolut 90']) assert.deepEqual(de(t), tira, t)
  assert.deepEqual(de('90 do Santander para a poupança do Revolut'), ['Santander', 'Poupança Revolut'])
  assert.deepEqual(de('90 da poupança do Revolut para o Santander'), ['Poupança Revolut', 'Santander'])
  assert.deepEqual(de('entre contas Revolut Santander 90'), ['Revolut', 'Santander'])
  const a = parse('Entre contas, Revolut Santander 20', P, now)
  for (const t of ['afinal foi para a poupança', 'poupança']) { const b = patch(t, a, P, now); assert.deepEqual([b.acc, b.to, b.desc], [...poe, 'Revolut → Poupança Revolut'], t) }
})
test('poupança do Santander', () => {
  const PS = 'Poupança Santander', PR = 'Poupança Revolut'
  const casos = {
    '50 do Santander para a poupança': ['Santander', PS], 'poupança Santander 50': ['Santander', PS], 'meti 50 na poupança do Santander': ['Santander', PS],
    'passei 50 do Revolut para a poupança do Santander': ['Revolut', PS], 'tirei 50 da poupança do Santander': [PS, 'Santander'], '50 da poupança para o Santander': [PS, 'Santander'],
    'da poupança do Revolut para a poupança do Santander 50': [PR, PS], 'da poupança do Santander para o Revolut 50': [PS, 'Revolut'], 'meti 50 na poupança': ['Revolut', PR]
  }
  for (const [t, c] of Object.entries(casos)) { const o = parse(t, P, now); assert.deepEqual([o.acc, o.to, o.val], [...c, '50'], t) }
  const a = parse('entre contas Santander Revolut 50', P, now)
  const c = (t, b = a) => { const o = patch(t, b, P, now); return [o.acc, o.to] }
  assert.deepEqual(c('afinal foi para a poupança'), ['Santander', PS])
  assert.deepEqual(c('foi para a poupança do Revolut'), ['Santander', PR])
  assert.deepEqual(c('afinal saiu da poupança do Santander'), [PS, 'Revolut'])
})
