import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useData } from '../lib/store.jsx'
import { dayKey } from '../lib/ics.js'
import { useCalendar } from '../lib/useCalendar.js'
import { LIFE_PTS } from '../lib/life.js'
import { ativa } from '../lib/hub.js'
import { useGame } from '../lib/useGame.js'
import { diaHoje as today, diaDe, fmtD, isoDay, MESES } from '../lib/format.js'
import { Icon, Section, Sheet, toast } from '../components/ui.jsx'
import { Hud } from '../components/Game.jsx'
import Tasks from '../components/Tasks.jsx'
import { DIAS, RotSheet, RoutineList, useRotinas } from '../components/Routines.jsx'
import { SleepCard } from '../components/Sleep.jsx'

const addDays = (d, n) => { const x = new Date(d + 'T12:00'); x.setDate(x.getDate() + n); return isoDay(x) }
const hm = d => d.toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit' })
const longDay = d => { const x = new Date(d + 'T12:00'); return `${DIAS[x.getDay()]}, ${x.getDate()} de ${MESES[x.getMonth()]}` }

export default function Day () {
  const D = useData(); const t = today()
  const urls = D.prefs.calendarios || []
  const cal = useCalendar(urls)
  const [calSheet, setCalSheet] = useState(false)
  const [rotSheet, setRotSheet] = useState(false)

  const evByDay = useMemo(() => { const m = {}; for (const e of cal.events) { const k = dayKey(e.start); (m[k] ||= []).push(e) } return m }, [cal.events])
  const { hoje: rotHoje, feitas } = useRotinas()
  const G = useGame()
  // o dia em peças: rotinas de hoje, tarefas para hoje (ou atrasadas) e o que já fechaste hoje
  const T = D.tarefas.filter(x => ativa(x) && (x.feito ? x.feito_em && diaDe(x.feito_em) === t : x.data && x.data <= t))
  const total = rotHoje.length + T.length, fechadas = feitas + T.filter(x => x.feito).length
  return (
    <>
      <header className="top"><div className="top-r1"><h1 className="ptitle">{longDay(t)}</h1><Link className="ibtn" to="/mais" aria-label="Mais"><Icon n="more" /></Link></div></header>
      <div className="cols">
      <div className="col">
        <section className="card hero sol">
          <div className="he-t"><p className="lbl">{total ? 'Feitas hoje' : 'Dia livre'}</p><button type="button" className="he-b" onClick={() => document.getElementById('sec-jogo')?.scrollIntoView({ behavior: 'smooth' })}>Nível {G.nivel}{G.seq > 0 && ` · ${G.seq} ${G.seq === 1 ? 'dia perfeito' : 'dias perfeitos'}`}</button></div>
          {total > 0
            ? <><p className="hero-n"><span className="big num">{fechadas}<span className="cents"> de {total}</span></span></p><div className="segs" aria-hidden="true">{Array.from({ length: total }, (_, i) => <i key={i} className={i < fechadas ? 'on' : ''} />)}</div></>
            : <p className="he-s">Sem rotinas nem tarefas para hoje.</p>}
          {total > 0 && <p className="he-s">{fechadas === total ? 'Tudo feito. Aproveita o resto do dia.' : [rotHoje.length - feitas > 0 && `${rotHoje.length - feitas} ${rotHoje.length - feitas === 1 ? 'rotina' : 'rotinas'}`, T.some(x => !x.feito) && `${T.filter(x => !x.feito).length} ${T.filter(x => !x.feito).length === 1 ? 'tarefa' : 'tarefas'}`].filter(Boolean).join(' e ') + ' por fazer.'}</p>}
        </section>

        <Section id="rotinas" title="Rotinas" right={rotHoje.length ? `${feitas} de ${rotHoje.length}` : ''}>
          {!D.rotinas.length && <p className="note" style={{ marginTop: 0 }}>Coisas que fazes todas as semanas, como ginásio, ler ou estudar. Cada uma feita dá pontos, cada uma falhada tira {Math.abs(LIFE_PTS.rotinaFalha)}, e um dia com todas feitas dá +{LIFE_PTS.diaPerfeito}.</p>}
          {D.rotinas.length > 0 && !rotHoje.length && <p className="empty">Hoje não tens rotinas.</p>}
          <RoutineList semana />
          <button className={'btn' + (D.rotinas.length ? '' : ' primary')} type="button" style={{ width: '100%', marginTop: 12 }} onClick={() => setRotSheet(true)}>{D.rotinas.length ? 'Gerir rotinas' : 'Criar rotinas'}</button>
        </Section>

        <Tasks />
      </div>
      <div className="col">
      <Section id="agenda" title="Agenda" right={urls.length ? (cal.loading ? 'a atualizar…' : '') : ''}>
        {!urls.length && <><p className="note" style={{ marginTop: 0 }}>Liga o calendário do iPhone ou do Google para veres aqui os teus eventos. Só leio, não mudo nada.</p><button className="btn primary" type="button" style={{ width: '100%', marginTop: 12 }} onClick={() => setCalSheet(true)}>Ligar calendário</button></>}
        {urls.length > 0 && <>
          {cal.err && <p className="wait">Não consegui ler o calendário: {cal.err}</p>}
          {[0, 1, 2, 3, 4, 5, 6].map(i => { const d = addDays(t, i); const es = evByDay[d] || []; if (i > 0 && !es.length) return null; return (
            <div key={d} className="ag-day"><h3>{i === 0 ? 'Hoje' : i === 1 ? 'Amanhã' : longDay(d).split(',')[0] + ', ' + fmtD(d)}</h3>
              {!es.length ? <p className="empty">Nada marcado.</p> : <ul className="ag">{es.map((e, k) => <li key={k}><span className="ag-h">{e.allDay ? 'dia todo' : hm(e.start)}</span><span className="ag-t">{e.title || '(sem título)'}{e.local && <small>{e.local}</small>}</span></li>)}</ul>}
            </div>) })}
          <button className="linkbtn" type="button" onClick={() => setCalSheet(true)}>Gerir calendários</button>
        </>}
      </Section>

        <SleepCard />
        <div id="sec-jogo"><Hud /></div>
      </div>
      </div>

      {calSheet && <CalSheet onClose={() => setCalSheet(false)} />}
      {rotSheet && <RotSheet onClose={() => setRotSheet(false)} />}
    </>
  )
}

function CalSheet ({ onClose }) {
  const D = useData()
  const urls = D.prefs.calendarios || []
  const [u, setU] = useState('')
  async function add () {
    const v = u.trim(); if (!/^(webcal|https):\/\//i.test(v)) return toast('Cola o link completo, começa por webcal:// ou https://')
    try { await D.setPref('calendarios', [...urls, v]); setU(''); toast('Calendário ligado.') } catch (e) { toast('Não guardei: ' + e.message) }
  }
  return (
    <Sheet title="Calendários" onClose={onClose}>
      <p className="note" style={{ marginTop: 0 }}><b>iPhone (iCloud):</b> na app Calendário toca em Calendários, depois no (i) ao lado do calendário. Liga "Calendário público" e toca em "Partilhar ligação" para copiar. Quem tiver esse link consegue ver os eventos, por isso não o partilhes.</p>
      <p className="note"><b>Google:</b> no computador, em calendar.google.com › Definições › o teu calendário › "Endereço secreto no formato iCal".</p>
      {urls.length > 0 && <ul className="kv">{urls.map((x, i) => <li key={i}><span><small>Calendário {i + 1} · {x.replace(/^(webcal|https):\/\/([^/]+).*/, '$2')}</small></span><button className="linkbtn neg" type="button" onClick={() => D.setPref('calendarios', urls.filter((_, k) => k !== i))}>Tirar</button></li>)}</ul>}
      <label className="field" style={{ marginTop: 12 }}>Link do calendário<input value={u} onChange={e => setU(e.target.value)} placeholder="webcal://…" autoCapitalize="off" autoCorrect="off" /></label>
      <button className="btn primary" type="button" style={{ width: '100%' }} onClick={add}>Ligar</button>
    </Sheet>
  )
}
