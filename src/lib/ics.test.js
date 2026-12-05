import test from 'node:test'
import assert from 'node:assert/strict'
import { parseICS, expand, dayKey } from './ics.js'
const ICS = `BEGIN:VCALENDAR
BEGIN:VEVENT
UID:a
SUMMARY:Aula de Estatística
DTSTART;TZID=Europe/Lisbon:20261201T090000
DTEND;TZID=Europe/Lisbon:20261201T103000
RRULE:FREQ=WEEKLY;BYDAY=TU,TH;UNTIL=20261231T235959Z
EXDATE;TZID=Europe/Lisbon:20261203T090000
END:VEVENT
BEGIN:VEVENT
UID:b
SUMMARY:Jantar\\, amigos
DTSTART;VALUE=DATE:20261205
DTEND;VALUE=DATE:20261206
END:VEVENT
BEGIN:VEVENT
UID:c
SUMMARY:Cancelado
STATUS:CANCELLED
DTSTART:20261205T100000Z
END:VEVENT
END:VCALENDAR`
test('lê eventos e repetições', () => {
  const ev = parseICS(ICS); assert.equal(ev.length, 2); assert.equal(ev[1].title, 'Jantar, amigos'); assert.ok(ev[1].allDay)
  const x = expand(ev, new Date(2026, 11, 1), new Date(2026, 11, 11))
  assert.deepEqual(x.filter(e => e.uid === 'a').map(e => dayKey(e.start)), ['2026-12-01', '2026-12-08', '2026-12-10'])
  assert.equal(x.find(e => e.uid === 'b').start.getHours(), 0)
})
