import { useEffect, useRef, useState } from 'react'
import { useData, ls } from '../lib/store.jsx'
import { LIFE_PTS } from '../lib/life.js'
import { diaHoje as today, diaDe, fmtD, isoDay } from '../lib/format.js'
import { Icon, Section, Sheet, toast } from './ui.jsx'

const addDays = (d, n) => { const x = new Date(d + 'T12:00'); x.setDate(x.getDate() + n); return isoDay(x) }
const addMonth = d => { const x = new Date(d + 'T12:00'); x.setMonth(x.getMonth() + 1); return isoDay(x) }
const nextWorkday = d => { let x = addDays(d, 1); while ([0, 6].includes(new Date(x + 'T12:00').getDay())) x = addDays(x, 1); return x }
export const REP = { '': 'Não repete', diaria: 'Todos os dias', uteis: 'Dias úteis', semanal: 'Todas as semanas', mensal: 'Todos os meses' }
const nextDate = (rep, d) => ({ diaria: addDays(d, 1), uteis: nextWorkday(d), semanal: addDays(d, 7), mensal: addMonth(d) }[rep])
export const PRI = { 3: { t: 'Alta', c: 'var(--neg)' }, 2: { t: 'Média', c: 'var(--warn)' }, 1: { t: 'Baixa', c: '#7fb4ff' }, 0: { t: 'Sem prioridade', c: 'var(--ink-3)' } }
const PCOL = ['#BCE1FF', '#ffd3c2', '#c6efdc', '#d9d1fb', '#f7e3b5', '#f6c9d9']
const PICO = { Universidade: '🎓', Pessoal: '🍃', Trabalho: '💼', Casa: '🏠', Desporto: '🏃', '': '📥' }
const pcol = p => { let h = 0; for (const c of p) h = (h * 31 + c.charCodeAt(0)) >>> 0; return PCOL[h % PCOL.length] }
const pname = p => p || 'Inbox'
const GROUPS = [['data', '📅', 'Data'], ['projeto', '📁', 'Projetos'], ['prioridade', '🚩', 'Prioridade'], ['hora', '🕒', 'Hora']]

// menu flutuante (estilo da imagem): lista com ✓ na opção escolhida
function Pop ({ label, value, options, onChange, extra }) {
  const [open, setOpen] = useState(false); const ref = useRef(null)
  useEffect(() => { if (!open) return; const h = e => { if (!ref.current?.contains(e.target)) setOpen(false) }; document.addEventListener('pointerdown', h); return () => document.removeEventListener('pointerdown', h) }, [open])
  return (
    <span className="pop" ref={ref}>
      <button type="button" className={'chip' + (value !== '' && value !== 0 && value != null ? ' set' : '')} aria-expanded={open} onClick={() => setOpen(o => !o)}>{label}</button>
      {open && <div className="pop-m" role="menu">{options.map(([v, l]) => <button key={String(v)} type="button" role="menuitemradio" aria-checked={v === value} onClick={() => { onChange(v); setOpen(false) }}><span className="pm-c">{v === value ? '✓' : ''}</span>{l}</button>)}{extra && extra(() => setOpen(false))}</div>}
    </span>
  )
}

function useProjects () {
  const D = useData()
  const extra = ls.get('projetos', [])
  return [...new Set(['', 'Universidade', 'Pessoal', ...extra, ...D.tarefas.map(t => t.projeto).filter(Boolean)])]
}
function NewProject ({ onPick, close }) {
  const [v, setV] = useState('')
  return <form className="pm-new" onSubmit={e => { e.preventDefault(); const n = v.trim(); if (!n) return; ls.set('projetos', [...new Set([...ls.get('projetos', []), n])]); onPick(n); close() }}><input value={v} onChange={e => setV(e.target.value)} placeholder="Novo projeto" aria-label="Novo projeto" /><button type="submit">+</button></form>
}

function Fields ({ f, set, projects }) {
  const t = today()
  return (
    <div className="chips wrapc">
      <Pop label={'📅 ' + (f.data === t ? 'Hoje' : f.data === addDays(t, 1) ? 'Amanhã' : f.data ? fmtD(f.data) : 'Sem data')} value={f.data === t ? 'hoje' : f.data === addDays(t, 1) ? 'amanha' : f.data ? 'data' : 'sem'} onChange={v => v === 'data' ? set('pickDate', true) : set('data', v === 'hoje' ? t : v === 'amanha' ? addDays(t, 1) : v === 'semana' ? addDays(t, 7) : null)} options={[['hoje', 'Hoje'], ['amanha', 'Amanhã'], ['semana', 'Daqui a uma semana'], ['data', 'Escolher data…'], ['sem', 'Sem data']]} />
      <Pop label={(PICO[f.projeto] || '📁') + ' ' + pname(f.projeto)} value={f.projeto} onChange={v => set('projeto', v)} options={projects.map(p => [p, (PICO[p] || '📁') + ' ' + pname(p)])} extra={close => <NewProject onPick={v => set('projeto', v)} close={close} />} />
      <Pop label={f.prioridade ? <><span style={{ color: PRI[f.prioridade].c }}>⚑</span> {PRI[f.prioridade].t}</> : '⚑ Prioridade'} value={f.prioridade} onChange={v => set('prioridade', v)} options={[3, 2, 1, 0].map(p => [p, <><span style={{ color: PRI[p].c }}>⚑</span> {PRI[p].t}</>])} />
      <Pop label={'🕒 ' + (f.hora || 'Hora')} value={f.hora || ''} onChange={v => v === 'outra' ? set('pickHora', true) : set('hora', v || null)} options={[['', 'Sem hora'], ['09:00', '09:00'], ['12:00', '12:00'], ['15:00', '15:00'], ['18:00', '18:00'], ['21:00', '21:00'], ['outra', 'Outra hora…']]} />
      <Pop label={'🔁 ' + (f.repetir ? REP[f.repetir] : 'Repetir')} value={f.repetir} onChange={v => set('repetir', v)} options={Object.entries(REP)} />
      <Pop label={'⭐ +' + f.pontos} value={f.pontos} onChange={v => set('pontos', v)} options={[[1, 'Pequena · +1'], [2, 'Média · +2'], [3, 'Grande · +3']]} />
      {f.pickDate && <input className="mini" type="date" value={f.data || ''} onChange={e => set('data', e.target.value || null)} aria-label="Data" />}
      {f.pickHora && <input className="mini" type="time" value={f.hora || ''} onChange={e => set('hora', e.target.value || null)} aria-label="Hora" />}
    </div>
  )
}

export default function Tasks () {
  const D = useData(); const t = today(); const projects = useProjects()
  const empty = () => ({ titulo: '', data: t, projeto: ls.get('t:proj', ''), prioridade: 0, hora: null, repetir: '', pontos: 1 })
  const [f, setF] = useState(empty)
  const [opts, setOpts] = useState(false)
  const [g, setG] = useState(() => ls.get('t:group', 'data'))
  const [edit, setEdit] = useState(null)
  const set = (k, v) => setF(x => ({ ...x, [k]: v }))
  const T = D.tarefas
  const abertas = T.filter(x => !x.feito)
  const feitasHoje = T.filter(x => x.feito && x.feito_em && diaDe(x.feito_em) === t)
  const sortT = (a, b) => (a.data || '9999').localeCompare(b.data || '9999') || (a.hora || '99').localeCompare(b.hora || '99') || b.prioridade - a.prioridade

  async function add (e) {
    e.preventDefault(); const titulo = f.titulo.trim(); if (!titulo) return
    const { pickDate, pickHora, ...row } = f
    try { await D.addTarefa({ ...row, titulo }); ls.set('t:proj', f.projeto); setF({ ...empty(), projeto: f.projeto }); setOpts(false) } catch (er) { toast('Não guardei: ' + er.message) }
  }
  async function toggle (x) {
    try {
      const on = !x.feito
      await D.updateTarefa(x.id, { feito: on, feito_em: on ? new Date().toISOString() : null })
      if (on && x.repetir) { const nd = nextDate(x.repetir, x.data || t); await D.addTarefa({ titulo: x.titulo, data: nd, projeto: x.projeto, prioridade: x.prioridade, hora: x.hora, repetir: x.repetir, pontos: x.pontos }); toast(`+${x.pontos}. Volta ${fmtD(nd)}.`) } else if (on) toast(`+${x.pontos} ${x.pontos === 1 ? 'ponto' : 'pontos'}. Boa!`)
    } catch (er) { toast('Não guardei: ' + er.message) }
  }

  // grupos
  let groups
  if (g === 'projeto') groups = projects.map(p => ({ k: p, t: (PICO[p] || '📁') + ' ' + pname(p), col: pcol(p || 'Inbox'), R: abertas.filter(x => (x.projeto || '') === p).sort(sortT) })).filter(x => x.R.length)
  else if (g === 'prioridade') groups = [3, 2, 1, 0].map(p => ({ k: p, t: PRI[p].t, R: abertas.filter(x => (x.prioridade || 0) === p).sort(sortT) })).filter(x => x.R.length)
  else if (g === 'hora') groups = [{ k: 'h', t: 'Hoje, por hora', R: abertas.filter(x => x.data && x.data <= t).sort((a, b) => (a.hora || '99').localeCompare(b.hora || '99')) }, { k: 'o', t: 'Depois', R: abertas.filter(x => !x.data || x.data > t).sort(sortT) }].filter(x => x.R.length)
  else {
    const fimSem = addDays(t, 7 - ((new Date(t + 'T12:00').getDay() + 6) % 7) - 1)
    groups = [
      { k: 'atr', t: 'Atrasadas', neg: true, R: abertas.filter(x => x.data && x.data < t) },
      { k: 'hoje', t: 'Hoje', R: abertas.filter(x => x.data === t) },
      { k: 'am', t: 'Amanhã', R: abertas.filter(x => x.data === addDays(t, 1)) },
      { k: 'sem', t: 'Esta semana', R: abertas.filter(x => x.data > addDays(t, 1) && x.data <= fimSem) },
      { k: 'dep', t: 'Mais tarde', R: abertas.filter(x => x.data > fimSem && x.data > addDays(t, 1)) },
      { k: 'sd', t: 'Sem data', R: abertas.filter(x => !x.data) }
    ].map(x => ({ ...x, R: x.R.sort(sortT) })).filter(x => x.R.length || x.k === 'hoje')
  }

  const Row = ({ x }) => (
    <li className={'task' + (x.feito ? ' done' : '')}>
      <button type="button" className="chk" style={x.prioridade && !x.feito ? { borderColor: PRI[x.prioridade].c } : undefined} aria-pressed={x.feito} aria-label={x.feito ? 'Desmarcar' : 'Marcar como feita'} onClick={() => toggle(x)}>{x.feito && <Icon n="check" s={16} />}</button>
      <button type="button" className="t-t t-btn" onClick={() => setEdit(x)}>
        <span>{x.titulo}</span>
        <small>
          {x.hora && <span className="t-h">{x.hora}</span>}
          {x.data && g !== 'data' && <span className={x.data < t && !x.feito ? 'neg' : ''}>{x.data === t ? 'hoje' : fmtD(x.data)}</span>}
          {x.data && g === 'data' && x.data < t && !x.feito && <span className="neg">era para {fmtD(x.data)}</span>}
          {g !== 'projeto' && <span className="t-p" style={{ background: pcol(x.projeto || 'Inbox') }}>{PICO[x.projeto] || '📁'} {pname(x.projeto)}</span>}
          {x.repetir && <span>🔁</span>}
          <span>+{x.pontos}</span>
        </small>
      </button>
    </li>
  )

  return (
    <Section id="tarefas" title="Tarefas" right={abertas.length || ''}>
      <form className="t-add" onSubmit={add}>
        <input value={f.titulo} onChange={e => set('titulo', e.target.value)} onFocus={() => setOpts(true)} placeholder="Nova tarefa" aria-label="Nova tarefa" />
        <button className="ibtn" type="submit" aria-label="Adicionar"><Icon n="plus" /></button>
      </form>
      {opts && <Fields f={f} set={set} projects={projects} />}
      <div className="t-bar">
        <Pop label={GROUPS.find(x => x[0] === g)[1] + ' ' + GROUPS.find(x => x[0] === g)[2] + ' ▾'} value={g} onChange={v => { setG(v); ls.set('t:group', v) }} options={GROUPS.map(([v, i, l]) => [v, i + ' ' + l])} />
        {atrasadasN(abertas, t) > 0 && <span className="hint neg">{atrasadasN(abertas, t)} atrasada{atrasadasN(abertas, t) > 1 ? 's' : ''} · −{Math.abs(LIFE_PTS.tarefaAtrasada)} cada</span>}
      </div>
      {groups.map(x => (
        <div key={x.k} className="t-grp">
          <h3 className={'sub-h' + (x.neg ? ' neg' : '')}>{x.col && <span className="dot" style={{ background: x.col }} />} {x.t} <small>{x.R.length || ''}</small></h3>
          {x.R.length ? <ul className="tasks">{x.R.map(y => <Row key={y.id} x={y} />)}</ul> : <p className="empty">Nada para hoje.</p>}
        </div>
      ))}
      {feitasHoje.length > 0 && <div className="t-grp"><h3 className="sub-h">Feitas hoje <small>{feitasHoje.length}</small></h3><ul className="tasks">{feitasHoje.map(y => <Row key={y.id} x={y} />)}</ul></div>}
      {edit && <TaskSheet x={edit} projects={projects} onClose={() => setEdit(null)} />}
    </Section>
  )
}
const atrasadasN = (A, t) => A.filter(x => x.data && x.data < t).length

function TaskSheet ({ x, projects, onClose }) {
  const D = useData()
  const [f, setF] = useState({ titulo: x.titulo, data: x.data, projeto: x.projeto || '', prioridade: x.prioridade || 0, hora: x.hora, repetir: x.repetir || '', pontos: x.pontos })
  const set = (k, v) => setF(o => ({ ...o, [k]: v }))
  async function save () { const { pickDate, pickHora, ...p } = f; if (!p.titulo.trim()) return; try { await D.updateTarefa(x.id, { ...p, titulo: p.titulo.trim() }); onClose() } catch (e) { toast('Não guardei: ' + e.message) } }
  async function del () { try { await D.removeTarefa(x.id); onClose(); toast('Tarefa apagada.', () => D.addTarefa({ titulo: x.titulo, data: x.data, projeto: x.projeto, prioridade: x.prioridade, hora: x.hora, repetir: x.repetir, pontos: x.pontos })) } catch (e) { toast('Não apaguei: ' + e.message) } }
  return (
    <Sheet title="Tarefa" onClose={onClose}>
      <label className="field">Nome<input value={f.titulo} onChange={e => set('titulo', e.target.value)} /></label>
      <Fields f={f} set={set} projects={projects} />
      <div className="row2" style={{ marginTop: 14 }}><button className="btn neg" type="button" onClick={del}>Apagar</button><button className="btn primary" type="button" onClick={save}>Guardar</button></div>
    </Sheet>
  )
}
