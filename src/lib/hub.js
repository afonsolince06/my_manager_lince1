// Cálculos da Início "assistente": pontuação do dia, quanto podes gastar, prazos, subscrições e plano do dia.
// Tudo local, a partir dos dados que já estão no Supabase.
import { isoDay, monthOf } from './format.js'
import { rotinaHoje } from './life.js'
import { spentIn } from './game.js'

export const addDays = (d, n) => { const x = new Date(d + 'T12:00'); x.setDate(x.getDate() + n); return isoDay(x) }
const daysIn = m => { const [y, mm] = m.split('-').map(Number); return new Date(y, mm, 0).getDate() }
export const diasEntre = (a, b) => Math.round((new Date(b + 'T12:00') - new Date(a + 'T12:00')) / 864e5)
export const ativa = t => t.estado !== 'cancelada'

// ---------- áreas ----------
export const AREAS_BASE = [
  { id: 'Pessoal', e: '🍃', ic: 'leaf', cor: '#c6efdc' },
  { id: 'Universidade', e: '🎓', ic: 'cap', cor: '#BCE1FF' },
  { id: 'JDC', e: '💼', ic: 'brief', cor: '#f7e3b5' }
]
export const areaInfo = (id, extra = []) => [...AREAS_BASE, ...extra].find(a => a.id === id) || { id, e: '📁', cor: '#d9d1fb' }

// ---------- dinheiro: quanto podes gastar por dia ----------
/** orçamentos sem sobreposição: os de subcategoria só contam se a categoria não tiver orçamento próprio */
export function budgetsSemDuplicar (budgets, m) {
  const bs = budgets.filter(b => !b.desde || b.desde <= m)
  const cats = new Set(bs.filter(b => !b.subcategoria).map(b => b.categoria))
  return bs.filter(b => !b.subcategoria || !cats.has(b.categoria))
}
export function porDia (rows, budgets, hoje) {
  const m = monthOf(hoje); const bs = budgetsSemDuplicar(budgets, m)
  if (!bs.length) return null
  const fim = `${m}-${String(daysIn(m)).padStart(2, '0')}`
  const limite = bs.reduce((s, b) => s + b.limite_c, 0)
  const gastoAteOntem = bs.reduce((s, b) => s + spentIn(rows, b, m + '-01', addDays(hoje, -1)), 0)
  const gastoHoje = bs.reduce((s, b) => s + spentIn(rows, b, hoje, hoje), 0)
  const dias = diasEntre(hoje, fim) + 1
  const resto = limite - gastoAteOntem
  const diaC = Math.max(0, Math.floor(resto / dias))
  return { limite, gasto: gastoAteOntem + gastoHoje, resto: resto - gastoHoje, dias, diaC, hojeC: gastoHoje, sobraHoje: diaC - gastoHoje }
}

// ---------- pontuação do dia ----------
/** 0–100 (ou null se não houver nada para medir). Junta rotinas, tarefas do dia e gasto dentro do limite diário. */
export function dayScore ({ d, tarefas, rotinas, feitos, rows, limiteDiaC }) {
  const parts = []
  const rot = rotinas.filter(r => rotinaHoje(r, d))
  if (rot.length) { const done = new Set(feitos.filter(f => f.dia === d).map(f => f.rotina_id)); parts.push({ k: 'Rotinas', v: rot.filter(r => done.has(r.id)).length / rot.length }) }
  const T = tarefas.filter(t => ativa(t) && t.data === d)
  if (T.length) parts.push({ k: 'Tarefas', v: T.filter(t => t.feito).length / T.length })
  if (limiteDiaC) {
    const g = -rows.filter(r => r.data === d && r.fluxo2 === 'gasto' && r.estado !== 'no extrato').reduce((s, r) => s + (r.impacto_c ?? r.valor_c), 0)
    parts.push({ k: 'Gasto', v: g <= limiteDiaC ? 1 : Math.max(0, limiteDiaC / g) })
  }
  if (!parts.length) return { score: null, parts }
  return { score: Math.round(parts.reduce((s, p) => s + p.v, 0) / parts.length * 100), parts }
}
export function scoreSeries (ctx, hoje, n = 14) {
  const out = []
  for (let i = n - 1; i >= 0; i--) { const d = addDays(hoje, -i); out.push({ d, ...dayScore({ ...ctx, d }) }) }
  return out
}
const avg = xs => { const v = xs.filter(x => x != null); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null }
/** diferença (pontos) entre a média dos últimos 7 dias e a dos 7 anteriores */
export function weekDelta (ctx, hoje) {
  const s = scoreSeries(ctx, hoje, 14).map(x => x.score)
  const a = avg(s.slice(7)), b = avg(s.slice(0, 7))
  return a == null || b == null ? null : Math.round(a - b)
}

// ---------- mapa do mês ----------
export function monthMap (ctx, m, hoje) {
  const n = daysIn(m); const out = []
  for (let i = 1; i <= n; i++) { const d = `${m}-${String(i).padStart(2, '0')}`; out.push({ d, futuro: d > hoje, ...(d <= hoje ? dayScore({ ...ctx, d }) : { score: null, parts: [] }) }) }
  return out
}

// ---------- prazos (exames, entregas) ----------
export const TIPOS = { exame: { t: 'Exame', ic: 'note', e: '📝' }, entrega: { t: 'Entrega', ic: 'upload', e: '📤' }, apresentacao: { t: 'Apresentação', ic: 'mic', e: '🎤' } }
export function prazos (tarefas, projetos, hoje, dias = 30) {
  const a = tarefas.filter(t => t.tipo && !t.feito && ativa(t) && t.data && t.data >= hoje && diasEntre(hoje, t.data) <= dias)
    .map(t => ({ k: 't' + t.id, titulo: t.titulo, data: t.data, hora: t.hora, tipo: t.tipo, area: t.area, projeto: t.projeto, faltam: diasEntre(hoje, t.data) }))
  const b = (projetos || []).filter(p => p.prazo && p.estado !== 'entregue' && p.estado !== 'arquivado' && p.prazo >= hoje && diasEntre(hoje, p.prazo) <= dias)
    .map(p => ({ k: 'p' + p.id, titulo: p.nome, data: p.prazo, tipo: 'projeto', area: p.area, projeto: p.nome, faltam: diasEntre(hoje, p.prazo) }))
  return [...a, ...b].sort((x, y) => x.data.localeCompare(y.data) || (x.hora || '99').localeCompare(y.hora || '99'))
}
export const faltamTxt = n => n === 0 ? 'hoje' : n === 1 ? 'amanhã' : `faltam ${n} dias`

// ---------- subscrições a renovar ----------
/** a partir dos pagamentos passados de cada subscrição, estima o próximo */
export function renovacoes (rows, hoje, dentro = 5) {
  const by = {}
  for (const r of rows) if (r.categoria === 'Subscrições' && r.valor_c < 0 && r.estado !== 'no extrato') (by[r.subcategoria || r.descricao] ||= []).push(r)
  const out = []
  for (const [nome, R] of Object.entries(by)) {
    const ds = [...new Set(R.map(r => r.data))].sort()
    const ult = ds[ds.length - 1]
    const gap = ds.length >= 2 ? diasEntre(ds[ds.length - 2], ult) : 0
    let prox
    if (gap >= 6 && gap <= 20) prox = addDays(ult, gap) // quinzenal/semanal
    else { const x = new Date(ult + 'T12:00'); x.setMonth(x.getMonth() + 1); prox = isoDay(x) }
    while (prox < hoje) { const x = new Date(prox + 'T12:00'); if (gap >= 6 && gap <= 20) x.setDate(x.getDate() + gap); else x.setMonth(x.getMonth() + 1); prox = isoDay(x) }
    const valor = -R.filter(r => r.data === ult).reduce((s, r) => s + r.valor_c, 0)
    const f = diasEntre(hoje, prox)
    if (f <= dentro) out.push({ nome, data: prox, valor, faltam: f })
  }
  return out.sort((a, b) => a.data.localeCompare(b.data))
}

// ---------- plano do dia ----------
const toMin = h => { const [a, b] = h.split(':').map(Number); return a * 60 + b }
const toH = m => `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`
/**
 * blocos de hoje: eventos e tarefas com hora ficam onde estão; as outras tarefas de hoje (e atrasadas)
 * entram nos buracos livres a partir de agora, das mais importantes para as menos, 45 min cada.
 */
export function planDay ({ eventos = [], tarefas, hoje, agoraMin, fimMin = 23 * 60, dur = 45 }) {
  const fixos = [
    ...eventos.filter(e => !e.allDay).map(e => ({ ini: e.ini, fim: Math.max(e.fim, e.ini + 15), titulo: e.titulo, tipo: 'evento' })),
    ...tarefas.filter(t => !t.feito && ativa(t) && t.data === hoje && t.hora).map(t => ({ ini: toMin(t.hora), fim: toMin(t.hora) + dur, titulo: t.titulo, tipo: 'tarefa', id: t.id, fixo: true }))
  ].sort((a, b) => a.ini - b.ini)
  const soltas = tarefas.filter(t => !t.feito && ativa(t) && t.data && t.data <= hoje && !(t.data === hoje && t.hora))
    .sort((a, b) => (b.prioridade || 0) - (a.prioridade || 0) || (a.data || '').localeCompare(b.data || ''))
  const blocos = [...fixos]
  let cur = Math.ceil(Math.max(agoraMin, 8 * 60) / 15) * 15
  const sobra = []
  for (const t of soltas) {
    // avança até haver um buraco de `dur` minutos
    let ok = false
    while (cur + dur <= fimMin) {
      const choca = blocos.find(b => cur < b.fim && cur + dur > b.ini)
      if (!choca) { ok = true; break }
      cur = Math.ceil(choca.fim / 15) * 15
    }
    if (!ok) { sobra.push(t); continue }
    blocos.push({ ini: cur, fim: cur + dur, titulo: t.titulo, tipo: 'tarefa', id: t.id, sugerido: true, prioridade: t.prioridade })
    cur += dur + 15
  }
  return { blocos: blocos.filter(b => b.fim > agoraMin || b.fixo).sort((a, b) => a.ini - b.ini).map(b => ({ ...b, h: toH(b.ini), hFim: toH(b.fim) })), sobra }
}

// ---------- "a seguir" ----------
export function aSeguir ({ eventos = [], tarefas, prazosL = [], renov = [], hoje, agoraMin }) {
  const it = []
  for (const e of eventos) if (!e.allDay && e.dia === hoje && e.fim > agoraMin) it.push({ k: 'e' + e.ini + e.titulo, quando: e.ini, h: toH(e.ini), titulo: e.titulo, sub: e.local || 'Calendário', tipo: 'evento', agora: e.ini <= agoraMin })
  for (const t of tarefas) if (!t.feito && ativa(t) && t.data === hoje && t.hora && toMin(t.hora) + 30 > agoraMin) it.push({ k: 't' + t.id, quando: toMin(t.hora), h: t.hora, titulo: t.titulo, sub: [t.area, t.projeto].filter(Boolean).join(' · ') || 'Tarefa', tipo: 'tarefa', id: t.id })
  it.sort((a, b) => a.quando - b.quando)
  const depois = [
    ...prazosL.filter(p => p.faltam <= 7).map(p => ({ k: p.k, titulo: p.titulo, sub: (TIPOS[p.tipo]?.t || 'Prazo do projeto') + ' · ' + faltamTxt(p.faltam), tipo: 'prazo', faltam: p.faltam })),
    ...renov.map(r => ({ k: 'r' + r.nome, titulo: r.nome, sub: 'Renova ' + faltamTxt(r.faltam).replace('faltam ', 'daqui a '), valor: r.valor, tipo: 'subscricao', faltam: r.faltam }))
  ].sort((a, b) => a.faltam - b.faltam)
  return { hoje: it, depois }
}

// ---------- revisão da semana ----------
export function semana ({ rows, tarefas, sono, ctx }, fimD) {
  const ini = addDays(fimD, -6)
  const gasto = -rows.filter(r => r.data >= ini && r.data <= fimD && r.fluxo2 === 'gasto' && r.estado !== 'no extrato').reduce((s, r) => s + (r.impacto_c ?? r.valor_c), 0)
  const feitas = tarefas.filter(t => t.feito && t.feito_em && t.feito_em.slice(0, 10) >= ini && t.feito_em.slice(0, 10) <= fimD).length
  const S = sono.filter(s => s.dia >= ini && s.dia <= fimD && s.minutos)
  const sonoMed = S.length ? Math.round(S.reduce((s, x) => s + x.minutos, 0) / S.length) : null
  const sc = []; for (let d = ini; d <= fimD; d = addDays(d, 1)) sc.push(dayScore({ ...ctx, d }).score)
  return { ini, fim: fimD, gasto, feitas, sonoMed, score: avg(sc) == null ? null : Math.round(avg(sc)) }
}

// ---------- hoje por área (estilo planner: Work 50%, Fitness 100%…) ----------
export function porArea (tarefas, areas, hoje) {
  return areas.map(a => {
    const T = tarefas.filter(t => ativa(t) && t.area === a.id && ((t.data && t.data <= hoje && !t.feito) || (t.feito && t.feito_em && (t.data === hoje || t.feito_em.slice(0, 10) === hoje))))
    const feitas = T.filter(t => t.feito).length
    return { ...a, feitas, total: T.length, pct: T.length ? feitas / T.length : null, prox: T.filter(t => !t.feito).sort((x, y) => (y.prioridade || 0) - (x.prioridade || 0)).slice(0, 3) }
  })
}
// ---------- semana em anéis ----------
export function semanaAneis (ctx, hoje) {
  const x = new Date(hoje + 'T12:00'); const seg = addDays(hoje, -((x.getDay() + 6) % 7))
  return Array.from({ length: 7 }, (_, i) => { const d = addDays(seg, i); const n = ctx.tarefas.filter(t => ativa(t) && t.data === d).length; return { d, futuro: d > hoje, n, ...(d <= hoje ? dayScore({ ...ctx, d }) : { score: null, parts: [] }) } })
}
// ---------- transitadas (atrasadas) ----------
export const transitadas = (tarefas, hoje) => tarefas.filter(t => !t.feito && ativa(t) && t.data && t.data < hoje).sort((a, b) => a.data.localeCompare(b.data))
