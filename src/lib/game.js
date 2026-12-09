// Jogo dos orçamentos: semanas e meses fechados dão (ou tiram) pontos. Tudo calculado a partir dos movimentos.
import { efeito } from './model.js'
import { isoDay, monthOf } from './format.js'

export const PTS = { semana: 1, semanaFalha: -1, mes: 3, mesFolga: 1, mesFalha: -2, perfeito: 5 }
export const LEVELS = ['Principiante', 'Atento', 'Focado', 'Disciplinado', 'Poupado', 'Estratega', 'Imparável', 'Mestre', 'Lenda', 'Mito']
const daysIn = m => { const [y, mm] = m.split('-').map(Number); return new Date(y, mm, 0).getDate() }
const addDays = (d, n) => { const x = new Date(d + 'T12:00'); x.setDate(x.getDate() + n); return isoDay(x) }
const mondayOf = d => { const x = new Date(d + 'T12:00'); const w = (x.getDay() + 6) % 7; x.setDate(x.getDate() - w); return isoDay(x) }
export const budgetName = (b, catName) => catName(b.categoria) + (b.subcategoria ? ' › ' + b.subcategoria : '')

const matches = b => r => r.fluxo2 === 'gasto' && r.estado !== 'no extrato' && r.categoria === b.categoria && (!b.subcategoria || r.subcategoria === b.subcategoria)
export const spentIn = (rows, b, from, to) => -rows.reduce((s, r) => (r.data >= from && r.data <= to && matches(b)(r) ? s + efeito(r) : s), 0)
// limite proporcional aos dias (um mês de 30 dias com 60 € dá 2 € por dia)
export function limitFor (b, from, to) { let t = 0; for (let d = from; d <= to; d = addDays(d, 1)) t += b.limite_c / daysIn(monthOf(d)); return Math.round(t) }

/** estado do mês: gasto, limite, ritmo esperado até hoje */
export function monthStatus (rows, b, m, today) {
  const from = m + '-01', end = `${m}-${String(daysIn(m)).padStart(2, '0')}`
  const to = today < end ? today : end
  const gasto = spentIn(rows, b, from, end)
  const ritmo = today >= end ? b.limite_c : limitFor(b, from, to)
  return { gasto, limite: b.limite_c, ritmo, fechado: today > end, falta: b.limite_c - gasto, folgaRitmo: ritmo - gasto }
}

/** eventos de pontos desde que cada orçamento existe; só conta semanas e meses já fechados */
export function events (rows, budgets, today) {
  const ev = []
  if (!budgets.length) return ev
  const start = budgets.reduce((m, b) => (b.desde < m ? b.desde : m), '9999') + '-01'
  // semanas (segunda a domingo) já terminadas
  for (let w = mondayOf(start); addDays(w, 6) < today; w = addDays(w, 7)) {
    const we = addDays(w, 6)
    for (const b of budgets) {
      const from = (b.desde + '-01') > w ? b.desde + '-01' : w
      if (from > we) continue
      const lim = limitFor(b, from, we), g = spentIn(rows, b, from, we)
      ev.push({ d: we, b, tipo: 'semana', ok: g <= lim, pts: g <= lim ? PTS.semana : PTS.semanaFalha, gasto: g, limite: lim })
    }
  }
  // meses já terminados
  const months = new Set(); for (let d = start; d < today; d = addDays(d, 28)) months.add(monthOf(d))
  for (const m of [...months].sort()) {
    const end = `${m}-${String(daysIn(m)).padStart(2, '0')}`; if (end >= today) continue
    const bs = budgets.filter(b => b.desde <= m); if (!bs.length) continue
    let all = true
    for (const b of bs) {
      const g = spentIn(rows, b, m + '-01', end), ok = g <= b.limite_c
      if (!ok) all = false
      ev.push({ d: end, b, tipo: 'mes', ok, pts: ok ? PTS.mes + (g <= b.limite_c * 0.8 ? PTS.mesFolga : 0) : PTS.mesFalha, gasto: g, limite: b.limite_c })
    }
    if (all && bs.length) ev.push({ d: end, tipo: 'perfeito', ok: true, pts: PTS.perfeito, mes: m })
  }
  return ev.sort((a, b) => b.d.localeCompare(a.d))
}

export function score (ev) {
  const pontos = ev.reduce((s, e) => s + e.pts, 0)
  const p = Math.max(0, pontos)
  // cada nível pede mais 10 pontos do que o anterior: 10, 20, 30...
  let lvl = 0, need = 10, base = 0
  while (p >= base + need && lvl < LEVELS.length - 1) { base += need; lvl++; need += 10 }
  // sequência: semanas seguidas em que todos os orçamentos ficaram dentro
  const weeks = {}; for (const e of ev) if (e.tipo === 'semana') weeks[e.d] = (weeks[e.d] ?? true) && e.ok
  let seq = 0; for (const d of Object.keys(weeks).sort().reverse()) { if (weeks[d]) seq++; else break }
  return { pontos, nivel: lvl + 1, nome: LEVELS[lvl], base, need, prog: Math.min(1, (p - base) / need), seq }
}
