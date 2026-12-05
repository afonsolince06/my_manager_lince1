// Leitor simples de calendários .ics: eventos, dia inteiro, repetições (RRULE) e exceções (EXDATE).
const unfold = t => t.replace(/\r?\n[ \t]/g, '')
const unesc = s => s.replace(/\\n/gi, ' ').replace(/\\([,;\\])/g, '$1').trim()
const pad = n => String(n).padStart(2, '0')
export const dayKey = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`

function parseDate (v, params) {
  const allDay = /VALUE=DATE(?!-)/.test(params) || /^\d{8}$/.test(v)
  const m = v.match(/^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})?(Z)?)?/)
  if (!m) return null
  const [, y, mo, d, h = '0', mi = '0', s = '0', z] = m
  const date = z ? new Date(Date.UTC(+y, mo - 1, +d, +h, +mi, +s)) : new Date(+y, mo - 1, +d, +h, +mi, +s)
  return { date, allDay }
}
function prop (line) {
  const i = line.indexOf(':'); if (i < 0) return null
  const head = line.slice(0, i); const [name, ...ps] = head.split(';')
  return { name: name.toUpperCase(), params: ps.join(';').toUpperCase(), value: line.slice(i + 1) }
}

export function parseICS (text) {
  const lines = unfold(text).split(/\r?\n/)
  const out = []; let ev = null
  for (const l of lines) {
    if (l === 'BEGIN:VEVENT') { ev = { exdates: [] }; continue }
    if (l === 'END:VEVENT') { if (ev?.start) out.push(ev); ev = null; continue }
    if (!ev) continue
    const p = prop(l); if (!p) continue
    if (p.name === 'SUMMARY') ev.title = unesc(p.value)
    else if (p.name === 'LOCATION') ev.local = unesc(p.value)
    else if (p.name === 'UID') ev.uid = p.value
    else if (p.name === 'DTSTART') { const d = parseDate(p.value, p.params); if (d) { ev.start = d.date; ev.allDay = d.allDay } }
    else if (p.name === 'DTEND') { const d = parseDate(p.value, p.params); if (d) ev.end = d.date }
    else if (p.name === 'DURATION') ev.dur = p.value
    else if (p.name === 'RRULE') ev.rrule = Object.fromEntries(p.value.split(';').map(x => x.split('=')))
    else if (p.name === 'EXDATE') for (const v of p.value.split(',')) { const d = parseDate(v, p.params); if (d) ev.exdates.push(+d.date) }
    else if (p.name === 'RECURRENCE-ID') { const d = parseDate(p.value, p.params); if (d) ev.recId = +d.date }
    else if (p.name === 'STATUS') ev.status = p.value
  }
  for (const e of out) {
    if (!e.end) {
      let ms = e.allDay ? 864e5 : 0
      const m = e.dur && e.dur.match(/P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?)?/)
      if (m) ms = ((+m[1] || 0) * 24 * 60 + (+m[2] || 0) * 60 + (+m[3] || 0)) * 6e4
      e.end = new Date(+e.start + ms)
    }
  }
  return out.filter(e => e.status !== 'CANCELLED')
}

const DOW = { SU: 0, MO: 1, TU: 2, WE: 3, TH: 4, FR: 5, SA: 6 }
/** eventos entre from e to (Dates), com repetições expandidas */
export function expand (events, from, to) {
  const res = []
  const overrides = new Set(events.filter(e => e.recId).map(e => e.uid + '|' + e.recId))
  for (const e of events) {
    const len = +e.end - +e.start
    const push = s => { if (e.exdates.includes(+s)) return; if (!e.recId && overrides.has(e.uid + '|' + +s)) return; const en = new Date(+s + len); if (en > from && s < to) res.push({ ...e, start: s, end: en }) }
    if (!e.rrule || e.recId) { push(e.start); continue }
    const r = e.rrule, f = r.FREQ, iv = +(r.INTERVAL || 1)
    const until = r.UNTIL ? parseDate(r.UNTIL, '').date : null
    let count = r.COUNT ? +r.COUNT : Infinity
    const byday = r.BYDAY ? r.BYDAY.split(',').map(x => DOW[x.slice(-2)]).filter(x => x != null) : null
    const step = (d, n) => { const x = new Date(d); if (f === 'DAILY') x.setDate(x.getDate() + n); else if (f === 'WEEKLY') x.setDate(x.getDate() + 7 * n); else if (f === 'MONTHLY') x.setMonth(x.getMonth() + n); else if (f === 'YEARLY') x.setFullYear(x.getFullYear() + n); return x }
    let n = 0
    for (let k = 0; k < 2000 && count > 0; k++) {
      const base = step(e.start, k * iv)
      if (base > to || (until && base > until && !(f === 'WEEKLY' && byday))) break
      let cands = [base]
      if (f === 'WEEKLY' && byday) {
        const mon = new Date(base); mon.setDate(mon.getDate() - ((mon.getDay() + 6) % 7))
        cands = byday.map(dw => { const x = new Date(mon); x.setDate(x.getDate() + ((dw + 6) % 7)); x.setHours(e.start.getHours(), e.start.getMinutes(), e.start.getSeconds()); return x }).filter(x => x >= e.start).sort((a, b) => a - b)
      }
      for (const c of cands) { if (until && c > until) { count = 0; break } if (count <= 0) break; count--; n++; push(c) }
    }
  }
  return res.sort((a, b) => a.start - b.start)
}
