import { useEffect, useMemo, useState } from 'react'
import { ls } from './store.jsx'
import { parseICS, expand, dayKey } from './ics.js'

// lê os calendários (.ics) através da função /api/ics; guarda a última resposta para abrir logo
export function useCalendar (urls) {
  const [st, setSt] = useState({ events: [], err: '', loading: false })
  const key = urls.join('|')
  useEffect(() => {
    if (!urls.length) { setSt({ events: [], err: '', loading: false }); return }
    let dead = false
    const from = new Date(); from.setHours(0, 0, 0, 0); const to = new Date(from); to.setDate(to.getDate() + 8)
    const build = texts => texts.flatMap((t, i) => expand(parseICS(t), from, to).map(e => ({ ...e, cal: i })))
    const cached = ls.get('cal:cache', null)
    if (cached?.key === key) setSt({ events: build(cached.texts), err: '', loading: true })
    else setSt(s => ({ ...s, loading: true }))
    Promise.all(urls.map(u => fetch('/api/ics', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ url: u }) }).then(async r => { if (!r.ok) throw new Error(await r.text()); return r.text() })))
      .then(texts => { if (dead) return; try { localStorage.setItem('cal:cache', JSON.stringify({ key, texts, quando: Date.now() })) } catch {} setSt({ events: build(texts), err: '', loading: false }) })
      .catch(e => { if (!dead) setSt(s => ({ ...s, err: e.message || 'erro', loading: false })) })
    return () => { dead = true }
  }, [key])
  return st
}

/** eventos num formato simples: dia, minutos de início/fim, título */
export function useEventos (urls) {
  const cal = useCalendar(urls)
  const ev = useMemo(() => cal.events.map(e => ({ dia: dayKey(e.start), ini: e.start.getHours() * 60 + e.start.getMinutes(), fim: dayKey(e.end) === dayKey(e.start) ? e.end.getHours() * 60 + e.end.getMinutes() : 24 * 60, titulo: e.title || '(sem título)', local: e.local, allDay: e.allDay })), [cal.events])
  return { ...cal, ev }
}
