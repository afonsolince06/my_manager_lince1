import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useData, ls } from '../lib/store.jsx'
import { parseICS, expand, dayKey } from '../lib/ics.js'
import { rotinaHoje, LIFE_PTS } from '../lib/life.js'
import { diaHoje as today, diaDe, fmtD, isoDay, MESES } from '../lib/format.js'
import { Icon, Section, Sheet, toast } from '../components/ui.jsx'
import GameCard from '../components/Game.jsx'

const DIAS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado']
const DL = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S']
const addDays = (d, n) => { const x = new Date(d + 'T12:00'); x.setDate(x.getDate() + n); return isoDay(x) }
const hm = d => d.toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit' })
const longDay = d => { const x = new Date(d + 'T12:00'); return `${DIAS[x.getDay()]}, ${x.getDate()} de ${MESES[x.getMonth()]}` }

function useCalendar (urls) {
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

export default function Day () {
  const D = useData(); const t = today()
  const urls = D.prefs.calendarios || []
  const cal = useCalendar(urls)
  const [calSheet, setCalSheet] = useState(false)
  const [rotSheet, setRotSheet] = useState(false)
  const [novo, setNovo] = useState(''); const [quando, setQuando] = useState('hoje'); const [pts, setPts] = useState(1); const [dataX, setDataX] = useState('')

  const evByDay = useMemo(() => { const m = {}; for (const e of cal.events) { const k = dayKey(e.start); (m[k] ||= []).push(e) } return m }, [cal.events])
  const rotHoje = D.rotinas.filter(r => rotinaHoje(r, t))
  const feitoHoje = id => D.feitos.some(f => f.rotina_id === id && f.dia === t)
  const T = D.tarefas
  const atrasadas = T.filter(x => !x.feito && x.data && x.data < t)
  const hoje = T.filter(x => (!x.feito && x.data === t) || (x.feito && x.feito_em && diaDe(x.feito_em) === t))
  const proximas = T.filter(x => !x.feito && x.data && x.data > t).sort((a, b) => a.data.localeCompare(b.data))
  const semData = T.filter(x => !x.feito && !x.data)

  async function addTask (e) {
    e.preventDefault(); const titulo = novo.trim(); if (!titulo) return
    const data = quando === 'hoje' ? t : quando === 'amanha' ? addDays(t, 1) : quando === 'data' ? (dataX || null) : null
    try { await D.addTarefa({ titulo, data, pontos: pts }); setNovo('') } catch (er) { toast('Não guardei: ' + er.message) }
  }
  async function toggleTask (x) {
    try { await D.updateTarefa(x.id, { feito: !x.feito, feito_em: x.feito ? null : new Date().toISOString() }); if (!x.feito) toast(`+${x.pontos} ${x.pontos === 1 ? 'ponto' : 'pontos'}. Boa!`) } catch (er) { toast('Não guardei: ' + er.message) }
  }
  async function toggleRot (r) {
    const on = !feitoHoje(r.id)
    try {
      await D.toggleRotina(r.id, t, on)
      if (on) { const resto = rotHoje.filter(x => x.id !== r.id && !feitoHoje(x.id)).length; toast(resto ? `+${r.pontos}. Faltam ${resto}.` : `+${r.pontos} e +${LIFE_PTS.diaPerfeito} pelo dia perfeito!`) }
    } catch (er) { toast('Não guardei: ' + er.message) }
  }
  const TaskRow = ({ x }) => (
    <li className={'task' + (x.feito ? ' done' : '')}>
      <button type="button" className="chk" aria-pressed={x.feito} aria-label={x.feito ? 'Desmarcar' : 'Marcar como feita'} onClick={() => toggleTask(x)}>{x.feito && <Icon n="check" s={16} />}</button>
      <span className="t-t">{x.titulo}<small>{x.data && x.data !== t ? (x.data < t ? 'era para ' : '') + fmtD(x.data) + ' · ' : ''}+{x.pontos}</small></span>
      <button type="button" className="ibtn ghost sm" aria-label="Apagar tarefa" onClick={() => D.removeTarefa(x.id)}><Icon n="x" s={16} /></button>
    </li>
  )

  return (
    <>
      <header className="top"><div className="top-r1"><h1 className="ptitle">{longDay(t)}</h1><Link className="ibtn" to="/mais" aria-label="Mais"><Icon n="more" /></Link></div></header>
      <section className="card"><GameCard /></section>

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

      <Section id="rotinas" title="Rotinas de hoje" right={rotHoje.length ? `${rotHoje.filter(r => feitoHoje(r.id)).length}/${rotHoje.length}` : ''}>
        {!D.rotinas.length && <p className="note" style={{ marginTop: 0 }}>Coisas que fazes todas as semanas, como ginásio, ler ou estudar. Cada uma feita dá pontos, cada uma falhada tira {Math.abs(LIFE_PTS.rotinaFalha)}, e um dia com todas feitas dá +{LIFE_PTS.diaPerfeito}.</p>}
        {D.rotinas.length > 0 && !rotHoje.length && <p className="empty">Hoje não tens rotinas.</p>}
        <ul className="tasks">{rotHoje.map(r => { const ok = feitoHoje(r.id); return (
          <li key={r.id} className={'task' + (ok ? ' done' : '')}><button type="button" className="chk" aria-pressed={ok} aria-label={ok ? 'Desmarcar' : 'Feita'} onClick={() => toggleRot(r)}>{ok && <Icon n="check" s={16} />}</button><span className="t-t">{r.titulo}<small>+{r.pontos}</small></span></li>) })}</ul>
        <button className={'btn' + (D.rotinas.length ? '' : ' primary')} type="button" style={{ width: '100%', marginTop: 12 }} onClick={() => setRotSheet(true)}>{D.rotinas.length ? 'Gerir rotinas' : 'Criar rotinas'}</button>
      </Section>

      <Section id="tarefas" title="Tarefas" right={T.filter(x => !x.feito).length || ''}>
        <form className="t-add" onSubmit={addTask}>
          <input value={novo} onChange={e => setNovo(e.target.value)} placeholder="Nova tarefa" aria-label="Nova tarefa" />
          <button className="ibtn" type="submit" aria-label="Adicionar"><Icon n="plus" /></button>
        </form>
        <div className="chips scroll">
          {[['hoje', 'Hoje'], ['amanha', 'Amanhã'], ['data', 'Data'], ['sem', 'Sem data']].map(([v, l]) => <button key={v} type="button" className="chip" aria-pressed={quando === v} onClick={() => setQuando(v)}>{l}</button>)}
          {[[1, 'Pequena +1'], [2, 'Média +2'], [3, 'Grande +3']].map(([v, l]) => <button key={v} type="button" className="chip" aria-pressed={pts === v} onClick={() => setPts(v)}>{l}</button>)}
        </div>
        {quando === 'data' && <label className="field">Data<input type="date" value={dataX} onChange={e => setDataX(e.target.value)} /></label>}
        {atrasadas.length > 0 && <><h3 className="sub-h neg">Atrasadas</h3><p className="note">Cada tarefa atrasada tira {Math.abs(LIFE_PTS.tarefaAtrasada)} ponto. Feita, ganhas os pontos na mesma.</p><ul className="tasks">{atrasadas.map(x => <TaskRow key={x.id} x={x} />)}</ul></>}
        <h3 className="sub-h">Hoje</h3>
        {hoje.length ? <ul className="tasks">{hoje.map(x => <TaskRow key={x.id} x={x} />)}</ul> : <p className="empty">Nada para hoje.</p>}
        {proximas.length > 0 && <><h3 className="sub-h">Próximas</h3><ul className="tasks">{proximas.map(x => <TaskRow key={x.id} x={x} />)}</ul></>}
        {semData.length > 0 && <><h3 className="sub-h">Sem data</h3><ul className="tasks">{semData.map(x => <TaskRow key={x.id} x={x} />)}</ul></>}
      </Section>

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

function RotSheet ({ onClose }) {
  const D = useData()
  const [titulo, setTitulo] = useState(''); const [dias, setDias] = useState([1, 2, 3, 4, 5]); const [pts, setPts] = useState(1)
  const ativas = D.rotinas.filter(r => r.ativo)
  async function add () {
    if (!titulo.trim()) return toast('Dá um nome à rotina.'); if (!dias.length) return toast('Escolhe pelo menos um dia.')
    try { await D.addRotina({ titulo: titulo.trim(), dias, pontos: pts, desde: today() }); setTitulo(''); toast('Rotina criada.') } catch (e) { toast('Não guardei: ' + e.message) }
  }
  const dl = r => r.dias.length === 7 ? 'todos os dias' : r.dias.slice().sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7)).map(d => DIAS[d].slice(0, 3).toLowerCase()).join(', ')
  return (
    <Sheet title="Rotinas" onClose={onClose}>
      {ativas.length > 0 && <ul className="kv" style={{ marginTop: 0 }}>{ativas.map(r => <li key={r.id}><span className="bal-acc"><span>{r.titulo}</span><small>{dl(r)} · +{r.pontos}</small></span><button className="linkbtn neg" type="button" onClick={() => D.updateRotina(r.id, { ativo: false })}>Parar</button></li>)}</ul>}
      <h3 className="sub-h">Nova rotina</h3>
      <label className="field">Nome<input value={titulo} onChange={e => setTitulo(e.target.value)} placeholder="Ginásio, ler 20 min, estudar…" /></label>
      <p className="note" style={{ marginTop: 0 }}>Dias</p>
      <div className="days">{[1, 2, 3, 4, 5, 6, 0].map(d => <button key={d} type="button" className="chip" aria-pressed={dias.includes(d)} aria-label={DIAS[d]} onClick={() => setDias(ds => ds.includes(d) ? ds.filter(x => x !== d) : [...ds, d])}>{DL[d]}</button>)}</div>
      <div className="chips">{[[1, '+1'], [2, '+2'], [3, '+3']].map(([v, l]) => <button key={v} type="button" className="chip" aria-pressed={pts === v} onClick={() => setPts(v)}>{l} pontos</button>)}</div>
      <div className="row2"><button className="btn" type="button" onClick={add}>Adicionar</button><button className="btn primary" type="button" onClick={onClose}>Feito</button></div>
    </Sheet>
  )
}
