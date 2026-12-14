// O motor do jogo: corações, moedas, combos, missões diárias e conquistas.
// Tudo é calculado a partir do histórico (tarefas, rotinas, orçamentos, movimentos), por isso nada se perde nem se pode "fazer batota" à mão.
import { isoDay } from './format.js'
import { LEVELS } from './game.js'
import { rotinaHoje } from './life.js'

export const INICIO = '2026-12-08' // o jogo novo (corações, missões, conquistas) conta a partir daqui
export const MAX_COR = 5
export const KO_XP = -10
export const MISSAO = { xp: 2, moedas: 3 }
export const BAU = { xp: 5, moedas: 10 }
export const COMBOS = { 3: 5, 7: 10, 14: 20, 30: 40 }
const addDays = (d, n) => { const x = new Date(d + 'T12:00'); x.setDate(x.getDate() + n); return isoDay(x) }
const hash = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; return h }
const FALHA = new Set(['rotina-falhada', 'tarefa-atrasada', 'semana', 'mes'])
const isBet = r => r.categoria === 'Apostas & Jogo' && r.valor_c < 0 && r.subcategoria !== 'Por conta de amigo'
const gastoDia = (rows, d) => -rows.filter(r => r.data === d && r.fluxo2 === 'gasto').reduce((s, r) => s + (r.impacto_c ?? r.valor_c), 0)

// missões possíveis: cada uma diz se está cumprida e quanto falta
export const MISSOES = {
  rotinas: { t: 'Faz todas as rotinas de hoje', ok: c => c.rotHoje > 0, f: c => ({ v: c.rotFeitas, de: c.rotHoje }) },
  tarefas2: { t: 'Fecha 2 tarefas', ok: () => true, f: c => ({ v: c.tarefas, de: 2 }) },
  tarefa1: { t: 'Fecha pelo menos 1 tarefa', ok: () => true, f: c => ({ v: c.tarefas, de: 1 }) },
  semApostas: { t: 'Dia sem apostas', ok: () => true, f: c => ({ v: c.apostas ? 0 : 1, de: 1, fimDoDia: true }) },
  registo: { t: 'Regista um gasto no assistente', ok: () => true, f: c => ({ v: Math.min(1, c.registos), de: 1 }) },
  gastoBaixo: { t: 'Gasta menos de 10 € hoje', ok: () => true, f: c => ({ v: c.gasto < 1000 ? 1 : 0, de: 1, fimDoDia: true, extra: c.gasto }) },
  semTvde: { t: 'Dia sem Uber nem Bolt', ok: () => true, f: c => ({ v: c.tvde ? 0 : 1, de: 1, fimDoDia: true }) }
}
export function missoesDoDia (d, temRotinas) {
  const pool = Object.keys(MISSOES).filter(k => k !== 'rotinas' && !(k === 'tarefa1'))
  const h = hash(d); const pick = []
  if (temRotinas) pick.push('rotinas')
  const p = [...pool]; let x = h
  while (pick.length < 3 && p.length) { const i = x % p.length; pick.push(p.splice(i, 1)[0]); x = Math.floor(x / 7) + 13 }
  // em dias sem rotinas, uma tarefa é mais justa que duas
  if (!temRotinas) { const i = pick.indexOf('tarefas2'); if (i >= 0) pick[i] = 'tarefa1' }
  return pick
}

export const CONQUISTAS = [
  { id: 'primeira', e: '👣', t: 'Primeiro passo', d: 'Fecha a primeira tarefa' },
  { id: 'perfeito', e: '✨', t: 'Dia perfeito', d: 'Todas as rotinas num dia' },
  { id: 'seq3', e: '🔥', t: 'Aquecer', d: '3 dias perfeitos seguidos' },
  { id: 'seq7', e: '🌋', t: 'Semana de ferro', d: '7 dias perfeitos seguidos' },
  { id: 'seq30', e: '👑', t: 'Hábito de rei', d: '30 dias perfeitos seguidos' },
  { id: 'bau', e: '🧰', t: 'Caçador de baús', d: 'Cumpre as 3 missões de um dia' },
  { id: 'bau5', e: '💎', t: 'Colecionador', d: 'Abre 5 baús' },
  { id: 't10', e: '✅', t: 'Despachado', d: '10 tarefas feitas' },
  { id: 't50', e: '🚀', t: 'Máquina', d: '50 tarefas feitas' },
  { id: 'orc', e: '💶', t: 'Contas em dia', d: 'Uma semana dentro do orçamento' },
  { id: 'mesorc', e: '🏆', t: 'Mês redondo', d: 'Mês com todos os orçamentos cumpridos' },
  { id: 'semBet7', e: '🧊', t: 'Sangue frio', d: '7 dias seguidos sem apostas' },
  { id: 'fenix', e: '🐦‍🔥', t: 'Fénix', d: 'Recupera de 1 para 5 corações' }
]
const CONQ_BONUS = { xp: 5, moedas: 10 }

/** corre o jogo dia a dia. base = eventos de orçamentos + tarefas + rotinas. */
export function play ({ base, rows, tarefas, rotinas, feitos, resgates = [], hoje, agora = new Date() }) {
  const out = []; const byDay = {}
  for (const e of base) (byDay[e.d] ||= []).push(e)
  const first = [base.reduce((m, e) => (e.d < m ? e.d : m), hoje), INICIO].sort()[0]
  const done = new Set(feitos.map(f => f.rotina_id + '|' + f.dia))
  const tarefasDia = {}; for (const e of base) if (e.tipo === 'tarefa') tarefasDia[e.d] = (tarefasDia[e.d] || 0) + 1
  const betDays = new Set(rows.filter(isBet).map(r => r.data))
  let xp = 0, moedas = 0, cor = MAX_COR, seq = 0, minCor = MAX_COR, baus = 0, nTarefas = 0, semBet = 0
  const got = {}
  const give = (d, tipo, xpv, mv, txt, extra = {}) => { xp += xpv; moedas += mv; out.push({ d, tipo, pts: xpv, moedas: mv, txt, ...extra }) }
  const unlock = (id, d) => { if (got[id]) return; got[id] = d; const c = CONQUISTAS.find(x => x.id === id); give(d, 'conquista', CONQ_BONUS.xp, CONQ_BONUS.moedas, c.e + ' ' + c.t, { conq: id }) }
  let today = null
  for (let d = first; d <= hoje; d = addDays(d, 1)) {
    const evs = byDay[d] || []; const novo = d >= INICIO
    for (const e of evs) { xp += e.pts; const m = e.pts > 0 ? e.pts : 0; moedas += m; out.push({ ...e, moedas: m }) }
    nTarefas += tarefasDia[d] || 0
    if (nTarefas >= 1) unlock('primeira', d); if (nTarefas >= 10) unlock('t10', d); if (nTarefas >= 50) unlock('t50', d)
    if (evs.some(e => e.tipo === 'semana' && e.ok)) unlock('orc', d)
    if (evs.some(e => e.tipo === 'perfeito')) unlock('mesorc', d)
    // sequência de dias perfeitos e combos
    const rotHoje = rotinas.filter(r => rotinaHoje(r, d)); const rotFeitas = rotHoje.filter(r => done.has(r.id + '|' + d)).length
    const perfeito = evs.some(e => e.tipo === 'dia-perfeito')
    if (perfeito) { seq++; unlock('perfeito', d); if (COMBOS[seq]) give(d, 'combo', COMBOS[seq], COMBOS[seq], `Combo de ${seq} dias perfeitos`); if (seq >= 3) unlock('seq3', d); if (seq >= 7) unlock('seq7', d); if (seq >= 30) unlock('seq30', d) } else if (rotHoje.length && d < hoje) seq = 0
    if (!novo) continue
    semBet = betDays.has(d) ? 0 : semBet + 1; if (semBet >= 7 && d < hoje) unlock('semBet7', d)
    // corações: cada falha tira um; chegar a 0 é KO
    for (const e of evs) if (FALHA.has(e.tipo) && e.pts < 0) {
      cor--; out.push({ d, tipo: 'coracao', pts: 0, moedas: 0, txt: 'Perdeste um coração · ' + (e.txt || 'orçamento') })
      if (cor <= 0) { give(d, 'ko', KO_XP, 0, 'KO! Ficaste sem corações'); cor = 3 }
      minCor = Math.min(minCor, cor)
    }
    // missões
    const ctx = { rotHoje: rotHoje.length, rotFeitas, tarefas: tarefasDia[d] || 0, apostas: betDays.has(d), registos: rows.filter(r => r.data === d && (r.origem === 'registo' || r.origem === 'atalho')).length, gasto: gastoDia(rows, d), tvde: rows.some(r => r.data === d && r.categoria === 'Mobilidade' && /uber|bolt|tvde/i.test((r.subcategoria || '') + ' ' + (r.descricao || ''))) }
    const ms = missoesDoDia(d, rotHoje.length > 0).map(k => { const p = MISSOES[k].f(ctx); const ok = p.v >= p.de; return { k, t: MISSOES[k].t, ...p, ok, pendente: d === hoje && p.fimDoDia } })
    let nOk = 0
    for (const m of ms) if (m.ok && !(m.pendente)) { nOk++; give(d, 'missao', MISSAO.xp, MISSAO.moedas, m.t) }
    if (nOk === ms.length && ms.length) { baus++; give(d, 'bau', BAU.xp, BAU.moedas, 'Baú das missões'); unlock('bau', d); if (baus >= 5) unlock('bau5', d); if (cor < MAX_COR) { cor++; out.push({ d, tipo: 'coracao+', pts: 0, moedas: 0, txt: 'Ganhaste um coração (baú)' }) } }
    if (perfeito && cor < MAX_COR) { cor++; out.push({ d, tipo: 'coracao+', pts: 0, moedas: 0, txt: 'Ganhaste um coração (dia perfeito)' }) }
    if (minCor <= 1 && cor === MAX_COR) unlock('fenix', d)
    if (d === hoje) today = { missoes: ms, ctx, rotHoje, rotFeitas }
  }
  const gasto = resgates.reduce((s, r) => s + r.custo, 0)
  for (const r of resgates) out.push({ d: isoDay(new Date(r.quando)), tipo: 'resgate', pts: 0, moedas: -r.custo, txt: 'Trocaste por ' + r.titulo })
  // nível
  const p = Math.max(0, xp); let lvl = 0, need = 10, lvBase = 0
  while (p >= lvBase + need && lvl < LEVELS.length - 1) { lvBase += need; lvl++; need += 10 }
  const xpHoje = out.filter(e => e.d === hoje).reduce((s, e) => s + e.pts, 0)
  return {
    ev: out.sort((a, b) => b.d.localeCompare(a.d)), xp, pontos: xp, moedas: moedas - gasto, ganhas: moedas, coracoes: cor, seq,
    nivel: lvl + 1, nome: LEVELS[lvl], base: lvBase, need, prog: Math.min(1, (p - lvBase) / need), falta: Math.max(0, lvBase + need - p),
    xpHoje, hoje: today, conquistas: CONQUISTAS.map(c => ({ ...c, quando: got[c.id] || null })),
    avisos: avisos({ cor, seq, today, tarefas, hoje, agora })
  }
}

function avisos ({ cor, seq, today, tarefas, hoje, agora }) {
  const a = []; const h = agora.getHours(); const tarde = h >= 20 || h < 2
  const faltam = today ? today.rotHoje.length - today.rotFeitas : 0
  if (cor <= 2) a.push({ n: 'mau', t: cor === 1 ? 'Só tens 1 coração. Mais uma falha e é KO (−10 XP).' : `Só tens ${cor} corações. Cumpre as missões para recuperar.` })
  if (faltam > 0 && tarde) a.push({ n: 'mau', t: `Faltam ${faltam} ${faltam === 1 ? 'rotina' : 'rotinas'}. Às 2h cada uma tira um coração${seq > 1 ? ` e perdes o combo de ${seq} dias` : ''}.` })
  else if (faltam > 0 && seq >= 2) a.push({ n: 'aviso', t: `Sequência de ${seq} dias em jogo. Faltam ${faltam} ${faltam === 1 ? 'rotina' : 'rotinas'} hoje.` })
  const prox = Object.keys(COMBOS).map(Number).find(n => n > seq)
  if (seq > 0 && prox && prox - seq === 1 && faltam > 0) a.push({ n: 'bom', t: `Completa hoje e chegas ao combo de ${prox} dias: +${COMBOS[prox]} XP e moedas.` })
  const amanha = addDays(hoje, 1)
  const atr = tarefas.filter(t => !t.feito && t.data === hoje).length
  if (atr && tarde) a.push({ n: 'aviso', t: `${atr} ${atr === 1 ? 'tarefa é' : 'tarefas são'} para hoje. Se passar das 2h, ${atr === 1 ? 'tira' : 'tiram'} um coração.` })
  const am = tarefas.filter(t => !t.feito && t.data === amanha).length
  if (am && !tarde && h >= 18) a.push({ n: 'info', t: `Amanhã tens ${am} ${am === 1 ? 'tarefa' : 'tarefas'}.` })
  return a
}
