// Sono: cada registo é a noite que acabou no dia em que acordaste (dia = data de acordar)
import { isoDay } from './format.js'

export const META_MIN = 8 * 60
const toMin = t => { if (!t) return null; const [h, m] = String(t).split(':').map(Number); return Number.isFinite(h) ? h * 60 + (m || 0) : null }
// deitar 23:30, acordar 07:15 → 465 min (passa a meia-noite sozinho)
export function durMin (deitar, acordar) {
  const d = toMin(deitar), a = toMin(acordar)
  if (d == null || a == null) return null
  const x = ((a - d) % 1440 + 1440) % 1440
  return x || null
}
// "7h30", "7:30", "7,5", "7.5", "7h", "450m" → minutos
export function parseDur (s) {
  const v = String(s || '').trim().toLowerCase().replace(/\s+/g, '')
  if (!v) return null
  let m
  if ((m = v.match(/^(\d{1,2})(?:h|:)(\d{1,2})?(?:m|min)?$/))) return +m[1] * 60 + (+m[2] || 0)
  if ((m = v.match(/^(\d{2,4})(?:m|min)$/))) return +m[1]
  if ((m = v.match(/^(\d{1,2})(?:[.,](\d+))?h?$/))) return Math.round(parseFloat(m[1] + '.' + (m[2] || '0')) * 60)
  return null
}
export const fmtDur = min => { if (min == null) return '—'; const h = Math.floor(min / 60), m = Math.round(min % 60); return m ? `${h}h${String(m).padStart(2, '0')}` : `${h}h` }
export const hhmm = t => (t ? String(t).slice(0, 5) : '')
const addDays = (d, n) => { const x = new Date(d + 'T12:00'); x.setDate(x.getDate() + n); return isoDay(x) }

// janela de n dias a acabar em `ate`, com os registos (ou null nos dias sem registo)
export function janela (rows, ate, n) {
  const by = Object.fromEntries(rows.map(r => [r.dia, r]))
  return Array.from({ length: n }, (_, i) => { const dia = addDays(ate, i - n + 1); return { dia, r: by[dia] || null } })
}

// hora de deitar em minutos a contar das 18h (para a média não se partir à meia-noite)
const deitarRel = t => { const m = toMin(t); return m == null ? null : (m - 18 * 60 + 1440) % 1440 }
const relToHHMM = r => { const m = Math.round(r + 18 * 60) % 1440; return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}` }

export function resumo (rows, ate, n, meta = META_MIN) {
  const w = janela(rows, ate, n).filter(x => x.r)
  const mins = w.map(x => x.r.minutos)
  const media = mins.length ? Math.round(mins.reduce((s, v) => s + v, 0) / mins.length) : null
  const qs = w.map(x => x.r.qualidade).filter(Boolean)
  const ds = w.map(x => deitarRel(x.r.deitar)).filter(v => v != null)
  const mediaDeitar = ds.length ? ds.reduce((s, v) => s + v, 0) / ds.length : null
  // regularidade: em média, quanto a hora de deitar foge da média (minutos)
  const desvio = ds.length > 1 ? Math.round(ds.reduce((s, v) => s + Math.abs(v - mediaDeitar), 0) / ds.length) : null
  return {
    dias: w.length, media,
    naMeta: mins.filter(v => v >= meta).length,
    divida: mins.reduce((s, v) => s + Math.max(0, meta - v), 0),
    qualidade: qs.length ? Math.round(qs.reduce((s, v) => s + v, 0) / qs.length * 10) / 10 : null,
    deitar: mediaDeitar == null ? null : relToHHMM(mediaDeitar), desvio,
    melhor: w.length ? w.reduce((a, b) => (b.r.minutos > a.r.minutos ? b : a)).r : null,
    pior: w.length ? w.reduce((a, b) => (b.r.minutos < a.r.minutos ? b : a)).r : null
  }
}

// dias seguidos com registo, a acabar hoje (ou ontem, se hoje ainda não registaste)
export function seguidos (rows, hoje) {
  const set = new Set(rows.map(r => r.dia))
  let d = set.has(hoje) ? hoje : addDays(hoje, -1), n = 0
  while (set.has(d)) { n++; d = addDays(d, -1) }
  return n
}
