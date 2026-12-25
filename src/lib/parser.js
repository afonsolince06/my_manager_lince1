// Percebe frases como "Uber 7,40 noite", "recebi 6 da Ana do jantar", "entrada 120 mesada", "café 1,20 ontem".
// Corre só no telemóvel: não chama nenhuma API.
import { CATS, catName, RULES, PERSON_RULES, TVDE_RE } from './categories.js'
import { norm, isoDay } from './format.js'

export const KW = [
  ...RULES,
  [/\buber\b/i, 'Mobilidade', 'Uber'], [/\bbolt\b/i, 'Mobilidade', 'Bolt'],
  [/\b(metro|comboio|cp|carris|autocarro|navegante|gasolina|combust|trotinete)/i, 'Mobilidade', 'Transportes'],
  [/\b(bet|betclic|betano|aposta|apostei|placard|solverde|trustly)/i, 'Apostas & Jogo', ''],
  [/\b(nova|ims|propina|associa|faculdade|universidade|aenms)/i, 'Educação', ''],
  [/\b(caf[eé]|padaria|pastel|pastelaria|saudade|lanche|snack|crunchy|bolo|croissant|nata|churros?|gelado|waffle|crepe|donut|bolacha|doce|sumo|[aá]gua|bebida|cerveja|imperial|fino|sandes|tosta|bifana|prego)/i, 'Alimentação', 'Cafetaria'],
  [/\b(restaurante|jantar|almo[cç]o|mc ?donald|burger|hamb[uú]rguer|pizza|sushi|kebab|tasca|refei[cç]|comida|uber ?eats|glovo|bolt food|poke|frango|francesinha|comer)/i, 'Alimentação', 'Restaurantes'],
  [/\b(continente|pingo|lidl|aldi|mercadona|minipre[cç]o|super|makro)/i, 'Supermercado & Casa', 'Supermercado'],
  [/\b(farm[aá]cia|m[eé]dico|consulta|dentista)/i, 'Saúde', ''],
  [/\b(prova|corrida|meia maratona|trail)/i, 'Desporto', 'Provas'],
  [/\b(gin[aá]sio|padel|futebol|desporto)/i, 'Desporto', ''],
  [/\b(spotify|netflix|subscri|icloud|youtube)/i, 'Subscrições', 'Outras'],
  [/\b(barbeiro|cabeleireiro)/i, 'Lazer', 'Barbeiro'],
  [/\b(cinema|concerto|bilhete|festa|bar|discoteca|viagem|voo|tap|ryanair)/i, 'Lazer', ''],
  [/\b(zara|roupa|fnac|worten|amazon|loja)/i, 'Compras', ''],
  [/\b(mesada|sal[aá]rio|bolsa)\b/i, 'Receitas', 'Mesada']
]
const FIXES = [
  [/\bi\.?\s?m\.?\s?s\b/gi, 'IMS'],
  [/\b(nova|bar|cantina)(\s+(?:da|de|do))?\s+(sms|ms|ims|imes|inês|ines)\b/gi, (m, a, b) => a + (b || '') + ' IMS'],
  [/\bsaudades?\b/gi, 'Saudade'], [/\bmac ?donald'?s?\b|\bmc ?donalds?\b/gi, "McDonald's"], [/\bcontinentes?\b/gi, 'Continente'],
  [/\bbolts?\b/gi, 'Bolt'], [/\bou?ber\b/gi, 'Uber'], [/\bbet ?clic[kq]?\b|\bbetcilc\b/gi, 'Betclic'], [/\bbet ?ano\b/gi, 'Betano'],
  [/\bem be way\b|\bmbway\b|\bm b way\b/gi, 'MB Way']
]
const NUMW = { zero: 0, um: 1, uma: 1, dois: 2, duas: 2, três: 3, tres: 3, quatro: 4, cinco: 5, seis: 6, sete: 7, oito: 8, nove: 9, dez: 10, onze: 11, doze: 12, treze: 13, catorze: 14, quatorze: 14, quinze: 15, dezasseis: 16, dezesseis: 16, dezassete: 17, dezessete: 17, dezoito: 18, dezanove: 19, dezenove: 19, vinte: 20, trinta: 30, quarenta: 40, cinquenta: 50, sessenta: 60, setenta: 70, oitenta: 80, noventa: 90, cem: 100, cento: 100, duzentos: 200, trezentos: 300, quatrocentos: 400, quinhentos: 500, mil: 1000 }
export function words2num (t) {
  const w = t.toLowerCase().replace(/[.,!?]/g, ' ').split(/\s+/).filter(Boolean)
  const group = i => {
    let tot = 0, j = i, any = false
    while (j < w.length) {
      if (NUMW[w[j]] !== undefined) { tot = w[j] === 'mil' ? (tot || 1) * 1000 : tot + NUMW[w[j]]; any = true; j++ } else if (w[j] === 'e' && NUMW[w[j + 1]] !== undefined && ((tot % 100 === 0 && tot >= 100 && NUMW[w[j + 1]] < 100) || (tot % 10 === 0 && tot >= 20 && tot % 100 < 100 && NUMW[w[j + 1]] < 10))) j++
      else break
    }
    return any ? { v: tot, j } : null
  }
  for (let i = 0; i < w.length; i++) {
    const g = group(i); if (!g) continue
    let j = g.j, e = false
    if (/^euros?$/.test(w[j] || '')) { e = true; j++ }
    if (!e && g.v <= 1 && !/^(e|vírgula|virgula)$/.test(w[j] || '')) continue // "um bar" não é valor
    let c = 0
    if (/^(e|vírgula|virgula)$/.test(w[j] || '')) { const g2 = group(j + 1); if (g2) c = g2.v }
    return g.v + (c ? ',' + String(c).padStart(2, '0') : '')
  }
  return ''
}
export function fixDictation (t) { let s = t; for (const [re, to] of FIXES) s = s.replace(re, to); return s }

const IN_RE = /\b(recebi|recebido|recebeu|entrada|entrou|devolveu|devolveram|devolvido|me mandou|mandou-me|mandou|mandaram|mandaram-me|me pagou|pagou-me|pagaram-me|ganhei|levantei|levantamento|reembols\w*)\b/i
const OUT_RE = /\b(sa[ií]da|gastei|paguei|despesa de|comprei|depositei|dep[oó]sito|enviei|mandei|transferi)\b/i
const REEMB_RE = /\b(despesas?|paguei|pagar|que (eu )?fiz|por (ele|ela|eles|elas|mim)|parte|devolveu|devolveram|reembols\w*)\b/i
export const ACCS = ['Revolut', 'Santander', 'MB Way', 'Dinheiro']
export const INTERNO = 'Poupança & Transferências Internas'
// contas onde o dinheiro está de facto (o MB Way sai do Santander)
export const POUPANCAS = { Revolut: 'Poupança Revolut', Santander: 'Poupança Santander' }
export const isPoupanca = c => Object.values(POUPANCAS).includes(c)
const principalDe = c => Object.keys(POUPANCAS).find(k => POUPANCAS[k] === c)
export const BANKS = ['Revolut', 'Santander', 'Dinheiro']
// contas que se podem escolher nos formulários
export const CONTAS = ['Revolut', POUPANCAS.Revolut, 'Santander', POUPANCAS.Santander, 'MB Way', 'Dinheiro', 'Outra']
export const otherAcc = a => principalDe(a) || (a === 'Santander' ? 'Revolut' : 'Santander')
export const arrow = (a, b) => `${a} → ${b}`
const accRe = a => new RegExp('\\b' + a.replace(/\s/g, '\\s?') + '\\b', 'i')
const CASH_RE = /\b(notas|dinheiro|cash|numer[aá]rio)\b/i
const POUP_RE = /\b(?:poupan[cç]as?|pocket|cofre)(?:\s+(?:(?:do|da|no|na|em)\s+)?(revolut|santander))?(?![\wà-ú])/gi
const bankRe = a => (a === 'Dinheiro' ? CASH_RE : accRe(a))
/** contas ditas no texto, por ordem. "poupança" sem banco é a do outro banco dito na frase, a de `banco`, ou a do Revolut */
function contasDitas (t, banco) {
  const found = []; let semBanco = null
  const resto = t.replace(POUP_RE, (m, b, i) => {
    if (b) { const a = POUPANCAS[b[0].toUpperCase() + b.slice(1).toLowerCase()]; if (!found.some(f => f.a === a)) found.push({ a, i }) } else semBanco ??= { i }
    return ' '.repeat(m.length)
  })
  for (const a of BANKS) { const m = resto.match(bankRe(a)); if (m) found.push({ a, i: m.index }) }
  found.sort((x, y) => x.i - y.i)
  if (semBanco) { semBanco.a = POUPANCAS[found.find(f => POUPANCAS[f.a])?.a] || POUPANCAS[banco] || POUPANCAS.Revolut; if (!found.some(f => f.a === semBanco.a)) found.push(semBanco) }
  return found.sort((x, y) => x.i - y.i)
}
/** de onde para onde: "Revolut Santander", "do Revolut para o Santander", "para o Santander do Revolut", "levantei 20 no multibanco" */
export function transferAccs (t, banco) {
  const found = contasDitas(t, banco)
  const before = f => t.slice(Math.max(0, f.i - 12), f.i)
  const to = found.find(f => /\b(para|pra|pro|p)\s*(o|a)?\s*(minha\s*)?$|→\s*$|->\s*$/i.test(before(f)))
  const from = found.find(f => f !== to && /\b(de|do|da|desde)\s*(a\s*)?(minha\s*)?$/i.test(before(f)))
  // "poupança Revolut 90", sem dizer o sentido: é pôr na poupança
  if (found.length === 2 && !to && !from && isPoupanca(found[0].a) && !isPoupanca(found[1].a)) return { from: found[1].a, to: found[0].a }
  if (found.length >= 2) {
    const f = from || found.find(x => x !== to) || found[0]
    const d = to || found.find(x => x !== f)
    return { from: f.a, to: d.a }
  }
  if (found.length === 1 && isPoupanca(found[0].a)) { const p = found[0].a; return !to && (from || /\b(tirei|retirei|resgatei|levantei)\b/i.test(t)) ? { from: p, to: principalDe(p) } : { from: principalDe(p), to: p } }
  if (/\b(levantei|levantar|levantamento)\b/i.test(t) && /\b(multibanco|atm|caixa)\b/i.test(t)) return { from: 'Santander', to: 'Dinheiro' }
  if (found.length === 1) return to ? { from: otherAcc(to.a), to: to.a } : { from: found[0].a, to: otherAcc(found[0].a) }
  return null
}
const INTERNO_RE = /\b(entre contas|minhas contas|poupan[cç]a|pocket|cofre|transferi para mim|passei)\b/i
const MESF = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro']

export function dateFrom (t, now = new Date()) {
  let d = null, rest = t
  const m1 = t.match(/\b(?:no\s+)?dia\s+(\d{1,2})(?:\s+de\s+([a-zç]+))?/i) || t.match(/\b(\d{1,2})\s+de\s+([a-zç]+)\b/i)
  const m2 = t.match(/\b(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?\b/)
  if (/\banteontem\b/i.test(t)) { d = new Date(now); d.setDate(d.getDate() - 2); rest = t.replace(/\banteontem\b/ig, ' ') } else if (/\bontem\b/i.test(t)) { d = new Date(now); d.setDate(d.getDate() - 1); rest = t.replace(/\bontem\b/ig, ' ') } else if (/\bhoje\b/i.test(t)) { d = new Date(now); rest = t.replace(/\bhoje\b/ig, ' ') } else if (m1) {
    const mi = m1[2] ? MESF.findIndex(x => norm(x).startsWith(norm(m1[2]).slice(0, 3))) : now.getMonth()
    if (mi >= 0 || !m1[2]) { d = new Date(now.getFullYear(), mi >= 0 ? mi : now.getMonth(), +m1[1]); if (d > now) d.setFullYear(d.getFullYear() - 1); rest = t.replace(m1[0], ' ') }
  } else if (m2) { let y = m2[3] ? +m2[3] : now.getFullYear(); if (y < 100) y += 2000; d = new Date(y, +m2[2] - 1, +m2[1]); rest = t.replace(m2[0], ' ') }
  return { d: d && !isNaN(d) ? isoDay(d) : null, rest }
}
function subFor (cat, sub, t) {
  if (cat === 'Mobilidade' && (sub === 'Uber' || sub === 'Bolt')) {
    if (/\bnoite|madrugada|sa[ií]da|discoteca\b/i.test(t)) return 'TVDE noite'
    if (/\b(dia|manh[aã]|tarde|aula|faculdade)\b/i.test(t)) return 'TVDE dia'
    return ''
  }
  if (cat === 'Apostas & Jogo') { if (/betclic/i.test(t)) return 'Betclic'; if (/betano/i.test(t)) return 'Betano' }
  return sub
}
const FILL = /\b(recebi|recebido|recebeu|entrada|entrou|paguei|gastei|despesas?|despesa de|sa[ií]da|comprei|depositei|enviei|mandei|transferi|ontem|anteontem|hoje|no|na|nos|nas|em|de|do|da|dos|das|para|pro|pra|ao|à|mb ?way|euros?|c[eê]ntimos|v[ií]rgula|que|eu|fiz|me|pagar|mandou|mandaram|pagou|reembolso|devolveu|devolveram|com|pelo|pela|um|uma)\b/ig

/** parse(texto, { pessoas: [...], correcoes: [...] }) -> { val, io, cat, sub, acc, who, d, desc } */
export function parse (text, ctx = {}, now = new Date()) {
  const pessoas = ctx.pessoas || []
  let t = fixDictation(String(text || ''))
  const dt = dateFrom(t, now); t = dt.rest
  if (!/\d/.test(t)) { const n = words2num(t); if (n) t = t + ' ' + n + ' €' }
  const o = { d: dt.d || isoDay(now) }
  const m = t.match(/(\d+(?:[.,]\d{1,2})?)\s*(€|eur|euros?)?/i); if (m) o.val = m[1].replace('.', ',')
  o.io = IN_RE.test(t) && !/\b(gastei|paguei)\s+\d/i.test(t) ? 'in' : 'out'
  let kw = null; for (const k of KW) if (k[0].test(t)) { kw = k; break }
  if (kw) { o.cat = kw[1]; o.sub = subFor(kw[1], kw[2], t) }
  if (/\bmb ?way\b/i.test(t)) o.acc = 'MB Way'
  if (/\b(notas|dinheiro|cash|numer[aá]rio)\b/i.test(t)) o.acc = 'Dinheiro'
  for (const a of ACCS) if (new RegExp('\\b' + a.replace(/\s/g, '\\s?') + '\\b', 'i').test(t)) o.acc = a
  // entre contas tuas: de onde sai e para onde vai
  const tr = transferAccs(t)
  const nBanks = contasDitas(t).length
  if (tr && !/\bmb ?way\b/i.test(t) && (INTERNO_RE.test(t) || nBanks >= 2 || (/\b(transferi|passei|meti)\b/i.test(t) && /\b(para|pro|pra)\s+(o\s+|a\s+)?(revolut|santander|dinheiro|notas)\b/i.test(t)) || (/\b(levantei|levantamento)\b/i.test(t) && /\b(multibanco|atm)\b/i.test(t)))) {
    o.cat = INTERNO; o.sub = ''; o.acc = tr.from; o.to = tr.to; o.io = 'out'; o.desc = o.parsedDesc = arrow(tr.from, tr.to); return o
  }
  // pessoa: conhecida, ou "do/da/ao/para o X" com maiúscula
  const pm = pessoas.find(p => new RegExp('\\b' + p.split(' ')[0] + '\\b', 'i').test(t))
  const pw = t.match(/(?:^|\s)(?:para o|para a|para|pro|pra|ao|à|do|da|de|pelo|pela)\s+([A-ZÀ-Ú][a-zà-ú]+)/)
  if (pm) o.who = pm
  else if (pw && !KW.some(([re]) => re.test(pw[1])) && !ACCS.some(a => norm(a) === norm(pw[1])) && !/^(Lisboa|Porto|Nova|Bar)$/.test(pw[1])) o.who = pw[1]
  // amigo + apostas: por defeito é dinheiro dele que apostas por ele; "entre amigos"/"apostámos" = aposta entre vocês
  if (o.who && o.cat === 'Apostas & Jogo') o.sub = /\b(entre amigos|apost[aá]mos|aposta com|perdi|ganhei)\b/i.test(t) ? 'Entre amigos' : 'Por conta de amigo'
  if (o.who && !o.cat) { const pr = PERSON_RULES[o.who.split(' ')[0]]; if (pr && o.io === 'out') { o.cat = pr[0]; o.sub = pr[1] } }
  // dinheiro de/para amigos: se diz para quê, fica nessa categoria (ex.: amigo pagou-me o Uber -> desconta em Mobilidade)
  if (!o.cat) o.cat = o.who ? 'Transferências & Grupo' : (o.io === 'in' ? 'Receitas' : 'Outros / Por Rever')
  const reemb = o.io === 'in' && REEMB_RE.test(t)
  if (reemb && o.cat === 'Receitas') o.cat = 'Transferências & Grupo'
  let desc = t.replace(/(\d+(?:[.,]\d{1,2})?)\s*(€|eur|euros?)?/ig, ' ').replace(FILL, ' ').replace(/(^|\s)(à|às|ó)(?=\s|$)/gi, ' ')
  if (o.who) desc = desc.replace(new RegExp('\\b' + o.who.split(' ')[0] + '\\b', 'i'), ' ')
  desc = desc.split(/\s+/).filter(w => w && NUMW[w.toLowerCase()] === undefined && !/^(e|o|a|os|as)$/i.test(w)).join(' ').replace(/^[,.\s-]+|[,.\s-]+$/g, '')
  if (o.acc && desc.toLowerCase() === o.acc.toLowerCase()) desc = ''
  desc = desc ? desc[0].toUpperCase() + desc.slice(1) : ''
  if (reemb) desc = ('Reembolso ' + desc).trim()
  if (!desc) desc = o.who ? (o.io === 'in' ? `De ${o.who}` : `Para ${o.who}`) : (kw && kw[2]) || catName(o.cat)
  o.desc = desc
  const learned = (ctx.correcoes || []).find(c => c.de === o.desc.toLowerCase())
  if (learned) { o.desc = learned.para; if (learned.categoria) o.cat = learned.categoria; if (learned.subcategoria) o.sub = learned.subcategoria; if (learned.sentido) o.io = learned.sentido }
  o.parsedDesc = desc
  return o
}

// ---- correções em conversa sobre o cartão aberto ----
const CORR_RE = /^\s*(afinal|n[aã]o\b|desculpa|ups|espera|corrig|enganei|errei|era\b|eram\b|foi\b|foram\b|muda|mete|p[oõ]e|troca|antes|a categoria|categoria|subcategoria|a conta|conta\b|a data|data\b|valor\b|o valor|é\b|e\b foi|com o|com a|pelo|pela)/i
export function looksQuestion (t) {
  return /\?\s*$/.test(t) || (/^\s*(quanto|quantos|quantas|qual|quais|onde|como|quando|porqu|por que|em que|mostra|lista|resume|resumo|explica|diz[- ]me|estou|t[eê]nho gasto|gastei mais|ajuda|saldo)/i.test(t) && !/^\s*gastei\s+\d/i.test(t))
}
export function isCorrection (t, card) {
  if (!card || looksQuestion(t)) return false
  if (CORR_RE.test(t)) return true
  if (/^\s*(entrada|sa[ií]da|despesa)\s*$/i.test(t)) return true
  const words = t.trim().split(/\s+/).length
  if (!card.val && (/\d/.test(t) || words2num(t))) return true
  return words <= 2 && !/\d/.test(t)
}
export function patch (t, base, ctx = {}, now = new Date()) {
  const o = { ...base }; const dt = dateFrom(fixDictation(t), now); const s = dt.rest; if (dt.d) o.d = dt.d
  const v = s.match(/(\d+(?:[.,]\d{1,2})?)/); if (v) o.val = v[1].replace('.', ','); else { const w = words2num(s); if (w) o.val = w }
  if (/\b(entrada|recebi|recebido|recebeste|devolveu|devolveram|entrou)\b/i.test(s)) o.io = 'in'; else if (/\b(sa[ií]da|despesa|paguei|gastei)\b/i.test(s)) o.io = 'out'
  const ns = norm(s)
  let c = null; for (const k of KW) if (k[0].test(s)) { c = k; break }
  const direct = CATS.find(x => { const w = norm(x.nome).split(/[^a-z]+/)[0]; const w2 = norm(x.id).split(/[^a-z]+/)[0]; return (w.length > 3 && ns.includes(w)) || (w2.length > 3 && ns.includes(w2)) })
  if (direct) { o.cat = direct.id; o.sub = '' } else if (c) { o.cat = c[1]; o.sub = subFor(c[1], c[2], s) }
  for (const x of CATS) for (const sub of x.subs) if (ns.includes(norm(sub))) { o.cat = x.id; o.sub = sub }
  const tvde = o.cat === 'Mobilidade' && o.sub !== 'Transportes' && (/^TVDE/.test(o.sub || '') || TVDE_RE.test((o.desc || '') + ' ' + s))
  if (tvde && /\bnoite\b/i.test(s)) o.sub = 'TVDE noite'
  else if (tvde && /\bdia\b/i.test(s) && !/\bdia\s+\d/.test(s)) o.sub = 'TVDE dia'
  if (o.cat === INTERNO || INTERNO_RE.test(s)) {
    const wasArrow = !o.desc || o.desc === arrow(base.acc, base.to)
    const banco = [base.acc, base.to].find(x => POUPANCAS[x])
    const ditas = contasDitas(s, banco); const tr = transferAccs(s, banco)
    if (ditas.length === 1 && isPoupanca(ditas[0].a)) { // "foi para a poupança", "saiu da poupança do Santander"
      if (tr.from === ditas[0].a) o.acc = tr.from; else o.to = tr.to
      if (o.acc === o.to) { if (tr.from === o.acc) o.to = otherAcc(o.acc); else o.acc = otherAcc(o.to) }
    } else if (tr) {
      const hasTo = /\b(para|pra|pro)\b/i.test(s), hasFrom = /\b(de|do|da)\s+(o\s+|a\s+)?(minha\s+)?(revolut|santander|dinheiro|notas|poupan[cç]a|pocket|cofre)/i.test(s)
      const two = ditas.length >= 2
      if (two || hasFrom) o.acc = tr.from
      if (two || hasTo) o.to = tr.to
      if (!two && !hasTo && !hasFrom) o.acc = tr.from
      if (o.acc === o.to) o.to = otherAcc(o.acc)
    }
    if (/\b(ao contr[aá]rio|inverte|troca(r)? as contas)\b/i.test(s)) { const x = o.acc; o.acc = o.to || otherAcc(x); o.to = x }
    if (INTERNO_RE.test(s)) { o.cat = INTERNO; o.sub = '' }
    if (!o.to) o.to = otherAcc(o.acc)
    o.io = 'out'
    if (wasArrow) o.desc = arrow(o.acc, o.to)
    return o
  }
  for (const a of ACCS) if (new RegExp('\\b' + a.replace(/\s/g, '\\s?') + '\\b', 'i').test(s)) o.acc = a
  const pm = (ctx.pessoas || []).find(p => new RegExp('\\b' + p.split(' ')[0] + '\\b', 'i').test(s)); if (pm) o.who = pm
  const dm = s.match(/\b(?:era|foi|chama-se|descri[cç][aã]o)\s+(?:no|na|em|o|a|um|uma|ao|à)?\s*([A-ZÀ-Ú][\wÀ-ú'&.\- ]{1,40})$/)
  if (dm && !direct) { const cand = dm[1].trim(); if (!ACCS.some(a => norm(a) === norm(cand))) o.desc = cand }
  return o
}

// ---- perguntas simples (respondidas com as tuas contas, sem IA paga) ----
export function parseQuestion (t, now = new Date()) {
  const s = norm(fixDictation(t))
  const q = { kind: 'sum', io: 'out', terms: [] }
  if (/\bapostas?|betclic|betano\b/.test(s) && /\b(saldo|liquido|ganhei|perdi|balanco)\b/.test(s)) q.kind = 'apostas'
  else if (/\b(resumo|resume|como estou|como vai)\b/.test(s)) q.kind = 'resumo'
  else if (/\b(devo|deve|me deve|devo ao|saldo com)\b/.test(s)) q.kind = 'pessoa'
  if (/\b(recebi|entrou|entradas|ganhei)\b/.test(s)) q.io = 'in'
  // período
  const d = new Date(now); const y = d.getFullYear(), mo = d.getMonth()
  const iso = x => isoDay(x)
  if (/\bmes passado\b/.test(s)) q.from = iso(new Date(y, mo - 1, 1)), q.to = iso(new Date(y, mo, 0)), q.label = 'no mês passado'
  else if (/\b(esta semana|ultimos 7 dias|semana)\b/.test(s)) { const a = new Date(d); a.setDate(a.getDate() - 6); q.from = iso(a); q.to = iso(d); q.label = 'nos últimos 7 dias' } else if (/\bhoje\b/.test(s)) q.from = q.to = iso(d), q.label = 'hoje'
  else if (/\bontem\b/.test(s)) { const a = new Date(d); a.setDate(a.getDate() - 1); q.from = q.to = iso(a); q.label = 'ontem' } else {
    const mi = MESF.findIndex(m => new RegExp('\\b' + norm(m) + '\\b').test(s))
    if (mi >= 0) { const yy = mi > mo ? y - 1 : y; q.from = iso(new Date(yy, mi, 1)); q.to = iso(new Date(yy, mi + 1, 0)); q.label = 'em ' + MESF[mi] } else if (/\b(sempre|total|ate hoje)\b/.test(s)) q.label = 'desde o início'
    else q.from = iso(new Date(y, mo, 1)), q.to = iso(d), q.label = 'este mês'
  }
  // o quê: categorias, subcategorias ou palavras soltas (Uber, Bolt, Saudade, Ana...)
  const rest = s.replace(/\b(quanto|quantos|quantas|gastei|gasto|recebi|em|no|na|nos|nas|de|do|da|com|e|este|esta|mes|passado|semana|hoje|ontem|ja|eu|o|a|os|as|total|qual|foi|meu|minha|euros?|sempre|ate|ultimos|dias?|\?|janeiro|fevereiro|marco|abril|maio|junho|julho|agosto|setembro|outubro|novembro|dezembro|saldo|devo|deve|me|ao|a)\b/g, ' ')
  q.terms = rest.split(/[^a-z0-9]+/).filter(w => w.length >= 3)
  return q
}
