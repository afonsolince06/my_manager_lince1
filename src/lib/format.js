const fmt = new Intl.NumberFormat('pt-PT', { style: 'currency', currency: 'EUR' })
export const eur = c => fmt.format((c || 0) / 100)
export const eurS = c => (c > 0 ? '+' : c < 0 ? '−' : '') + fmt.format(Math.abs(c || 0) / 100)
export const MES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez']
export const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro']
export const cap = s => (s ? s[0].toUpperCase() + s.slice(1) : s)
export const fmtD = d => { const [, m, dd] = d.split('-'); return `${+dd} ${MES[m - 1]}` }
export const monthName = k => { const [y, m] = k.split('-'); return `${cap(MESES[m - 1])} ${y}` }
export const isoDay = d => new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10)
export const today = () => isoDay(new Date())
export const monthOf = d => d.slice(0, 7)
export function dayLabel (d) {
  const t = today(); if (d === t) return 'Hoje'
  const y = new Date(); y.setDate(y.getDate() - 1); if (d === isoDay(y)) return 'Ontem'
  return fmtD(d) + (d.slice(0, 4) === t.slice(0, 4) ? '' : ' ' + d.slice(0, 4))
}
// "12,50" | "12.5" | "1.234,56" -> cêntimos
export function cents (v) {
  const s = String(v ?? '').replace(/\s|€/g, '').replace(/\.(?=\d{3}\b)/g, '').replace(',', '.')
  const n = Number(s); return isFinite(n) && n > 0 ? Math.round(n * 100) : 0
}
export const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
// O "dia" das rotinas e tarefas muda às 2 da manhã (à 1h ainda conta como o dia anterior).
export const DIA_COMECA_H = 2
export const diaDe = d => isoDay(new Date(new Date(d).getTime() - DIA_COMECA_H * 36e5))
export const diaHoje = () => diaDe(Date.now())

// ordena movimentos: dia mais recente primeiro; no mesmo dia, o mais recente (id maior) primeiro
export const byDateDesc = (a, b) => (b.data || '').localeCompare(a.data || '') || (b.id || 0) - (a.id || 0)
