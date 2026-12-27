import { dayKey } from './ics.js'
/** eventos do .ics num formato simples: dia, minutos de início/fim, título */
export const toEventos = events => events.map(e => ({ dia: dayKey(e.start), ini: e.start.getHours() * 60 + e.start.getMinutes(), fim: dayKey(e.end) === dayKey(e.start) ? e.end.getHours() * 60 + e.end.getMinutes() : 24 * 60, titulo: e.title || '(sem título)', local: e.local, allDay: e.allDay }))
