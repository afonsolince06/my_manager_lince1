import { useEffect, useRef, useState } from 'react'
import { useData, ls } from '../lib/store.jsx'
import { LIFE_PTS } from '../lib/life.js'
import { diaHoje as today, diaDe, fmtD, isoDay } from '../lib/format.js'
import { Icon, Section, Sheet, toast } from './ui.jsx'
import { TIPOS, ativa } from '../lib/hub.js'
import { lerTarefa } from '../lib/quando.js'
import { AreaIcon, useAreas } from './Areas.jsx'

const addDays = (d, n) => { const x = new Date(d + 'T12:00'); x.setDate(x.getDate() + n); return isoDay(x) }
const addMonth = d => { const x = new Date(d + 'T12:00'); x.setMonth(x.getMonth() + 1); return isoDay(x) }
const nextWorkday = d => { let x = addDays(d, 1); while ([0, 6].includes(new Date(x + 'T12:00').getDay())) x = addDays(x, 1); return x }
export const REP = { '': 'Não repete', diaria: 'Todos os dias', uteis: 'Dias úteis', semanal: 'Todas as semanas', mensal: 'Todos os meses' }
const nextDate = (rep, d) => ({ diaria: addDays(d, 1), uteis: nextWorkday(d), semanal: addDays(d, 7), mensal: addMonth(d) }[rep])
export const PRI = { 3: { t: 'Alta', c: 'var(--neg)' }, 2: { t: 'Média', c: 'var(--warn)' }, 1: { t: 'Baixa', c: '#7fb4ff' }, 0: { t: 'Sem prioridade', c: 'var(--ink-3)' } }
const PCOL = ['#BCE1FF', '#ffd3c2', '#c6efdc', '#d9d1fb', '#f7e3b5', '#f6c9d9']
export const pcolBase = p => { let h = 0; for (const c of p) h = (h * 31 + c.charCodeAt(0)) >>> 0; return PCOL[h % PCOL.length] }
let PROJ_COR = {}
const pcol = p => PROJ_COR[p] || pcolBase(p)
export const ESTADOS_T = { '': 'Por fazer', em_curso: 'Em curso', feita: 'Feita', cancelada: 'Cancelada' }
const EST_IC = { '': '○', em_curso: '◐', feita: '●', cancelada: '⊘' }
const pname = p => p || 'Sem projeto'
const GROUPS = [['data', 'data'], ['area', 'área'], ['projeto', 'projeto'], ['prioridade', 'prioridade'], ['hora', 'hora']]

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
  PROJ_COR = Object.fromEntries(D.projetos.filter(p => p.cor).map(p => [p.nome, p.cor]))
  return [...new Set(['', ...D.projetos.filter(p => p.estado !== 'arquivado').map(p => p.nome), ...D.tarefas.map(t => t.projeto).filter(Boolean)])]
}
function NewProject ({ onPick, close, area }) {
  const D = useData(); const [v, setV] = useState('')
  return <form className="pm-new" onSubmit={async e => { e.preventDefault(); const n = v.trim(); if (!n) return; try { if (!D.projetos.some(p => p.nome === n)) await D.addProjeto({ nome: n, area: area || 'Universidade', estado: 'em_curso' }); onPick(n); close() } catch (er) { toast('Não guardei: ' + er.message) } }}><input value={v} onChange={e => setV(e.target.value)} placeholder="Novo projeto" aria-label="Novo projeto" /><button type="submit">+</button></form>
}

// datas e horas escritas no nome da tarefa ("amanhã às 15h"). O que escolhes nos botões ganha sempre ao que está escrito
const soLinha = ({ pickDate, pickHora, mData, mHora, literal, ...row }) => row
export function lida (f, hoje) {
  if (f.literal) return f
  const { titulo, data, hora } = lerTarefa(f.titulo, hoje)
  if (!data && !hora) return f
  return { ...f, titulo, data: f.mData ? f.data : data || f.data || hoje, hora: f.mHora ? f.hora : hora || f.hora, percebi: true }
}
const marca = (k, v) => (k === 'titulo' ? { titulo: v, ...(!v && { literal: false }) } : { [k]: v, ...(k === 'data' && { mData: true }), ...(k === 'hora' && { mHora: true }) })
function Percebi ({ f, L, set }) {
  const t = today()
  if (f.literal) return <p className="quando">Fica com o texto tal como está. <button type="button" className="linkbtn" onClick={() => set('literal', false)}>Usar a data</button></p>
  if (!L.percebi) return null
  return <p className="quando" aria-live="polite"><Icon n="cal" s={16} /><span><b>{L.titulo}</b> {L.data === t ? 'hoje' : L.data === addDays(t, 1) ? 'amanhã' : fmtD(L.data)}{L.hora ? ' às ' + L.hora : ''}</span><button type="button" className="linkbtn" onClick={() => set('literal', true)}>Deixar o texto</button></p>
}

export function Fields ({ f, set, projects, full }) {
  const t = today(); const areas = useAreas(); const D = useData()
  const pa = p => D.projetos.find(x => x.nome === p)?.area
  return (
    <div className="chips wrapc">
      <Pop label={<><Icon n="cal" s={15} /> {f.data === t ? 'Hoje' : f.data === addDays(t, 1) ? 'Amanhã' : f.data ? fmtD(f.data) : 'Sem data'}</>} value={f.data === t ? 'hoje' : f.data === addDays(t, 1) ? 'amanha' : f.data ? 'data' : 'sem'} onChange={v => v === 'data' ? set('pickDate', true) : set('data', v === 'hoje' ? t : v === 'amanha' ? addDays(t, 1) : v === 'semana' ? addDays(t, 7) : null)} options={[['hoje', 'Hoje'], ['amanha', 'Amanhã'], ['semana', 'Daqui a uma semana'], ['data', 'Escolher data…'], ['sem', 'Sem data']]} />
      <Pop label={<><AreaIcon id={f.area} s={15} /> {f.area || 'Área'}</>} value={f.area} onChange={v => set('area', v)} options={[['', 'Sem área'], ...areas.map(a => [a.id, <><AreaIcon id={a.id} s={15} /> {a.id}</>])]} />
      <Pop label={<><Icon n="folder" s={15} /> {pname(f.projeto)}</>} value={f.projeto} onChange={v => { set('projeto', v); const a = pa(v); if (a) set('area', a) }} options={projects.filter(p => !p || !f.area || !pa(p) || pa(p) === f.area).map(p => [p, <><span className="dot" style={{ background: p ? pcol(p) : 'var(--card-3)' }} /> {pname(p)}</>])} extra={close => <NewProject area={f.area} onPick={v => set('projeto', v)} close={close} />} />
      <Pop label={<><Icon n={TIPOS[f.tipo]?.ic || 'check'} s={15} /> {TIPOS[f.tipo]?.t || 'Tarefa'}</>} value={f.tipo || ''} onChange={v => set('tipo', v)} options={[['', 'Tarefa normal'], ...Object.entries(TIPOS).map(([k, x]) => [k, x.t + ' (conta como prazo)'])]} />
      {full && <Pop label={EST_IC[f.estado || ''] + ' ' + ESTADOS_T[f.estado || '']} value={f.estado || ''} onChange={v => set('estado', v)} options={Object.entries(ESTADOS_T).map(([k, l]) => [k, EST_IC[k] + ' ' + l])} />}
      <Pop label={f.prioridade ? <><span style={{ color: PRI[f.prioridade].c, display: 'inline-flex' }}><Icon n="flag" s={15} /></span> {PRI[f.prioridade].t}</> : <><Icon n="flag" s={15} /> Prioridade</>} value={f.prioridade} onChange={v => set('prioridade', v)} options={[3, 2, 1, 0].map(p => [p, <><span className="dot" style={{ background: PRI[p].c }} /> {PRI[p].t}</>])} />
      <Pop label={<><Icon n="clock" s={15} /> {f.hora || 'Hora'}</>} value={f.hora || ''} onChange={v => v === 'outra' ? set('pickHora', true) : set('hora', v || null)} options={[['', 'Sem hora'], ['09:00', '09:00'], ['12:00', '12:00'], ['15:00', '15:00'], ['18:00', '18:00'], ['21:00', '21:00'], ['outra', 'Outra hora…']]} />
      <Pop label={<><Icon n="repeat" s={15} /> {f.repetir ? REP[f.repetir] : 'Repetir'}</>} value={f.repetir} onChange={v => set('repetir', v)} options={Object.entries(REP)} />
      <Pop label={<><Icon n="star" s={15} /> +{f.pontos}</>} value={f.pontos} onChange={v => set('pontos', v)} options={[[1, 'Pequena · +1'], [2, 'Média · +2'], [3, 'Grande · +3']]} />
      {f.pickDate && <input className="mini" type="date" value={f.data || ''} onChange={e => set('data', e.target.value || null)} aria-label="Data" />}
      {f.pickHora && <input className="mini" type="time" value={f.hora || ''} onChange={e => set('hora', e.target.value || null)} aria-label="Hora" />}
    </div>
  )
}

/** marcar ou desmarcar uma tarefa; as que repetem voltam na data seguinte */
export function useToggleTarefa () {
  const D = useData(); const t = today()
  return async x => {
    try {
      const on = !x.feito
      await D.updateTarefa(x.id, { feito: on, feito_em: on ? new Date().toISOString() : null, estado: on ? 'feita' : '' })
      if (on && x.repetir) { const nd = nextDate(x.repetir, x.data || t); await D.addTarefa({ titulo: x.titulo, data: nd, area: x.area || '', projeto: x.projeto, prioridade: x.prioridade, hora: x.hora, repetir: x.repetir, pontos: x.pontos, tipo: x.tipo || '' }); toast(`+${x.pontos}. Volta ${fmtD(nd)}.`) } else if (on) toast(`+${x.pontos} ${x.pontos === 1 ? 'ponto' : 'pontos'}. Boa!`)
    } catch (er) { toast('Não guardei: ' + er.message) }
  }
}

/** uma tarefa. sem = o que já se sabe pelo sítio onde está ('data', 'area', 'projeto') e não vale a pena repetir */
export function TaskRow ({ x, onOpen, sem = [], right }) {
  const D = useData(); const t = today(); const toggle = useToggleTarefa()
  const atrasada = x.data && x.data < t && !x.feito
  const cor = D.projetos.find(p => p.nome === x.projeto)?.cor || pcolBase(x.projeto || '')
  return (
    <li className={'task' + (x.feito ? ' done' : '')}>
      <button type="button" className="chk" style={x.prioridade && !x.feito ? { borderColor: PRI[x.prioridade].c } : undefined} aria-pressed={x.feito} aria-label={(x.feito ? 'Desmarcar ' : 'Marcar como feita: ') + x.titulo} onClick={() => toggle(x)}>{x.feito && <Icon n="check" s={16} />}</button>
      <button type="button" className="t-t t-btn" onClick={() => onOpen(x)}>
        <span>{x.titulo}</span>
        <small>
          {x.hora && <span className="t-h">{x.hora}</span>}
          {atrasada ? <span className="neg">era para {fmtD(x.data)}</span> : x.data && !sem.includes('data') && <span>{x.data === t ? 'hoje' : fmtD(x.data)}</span>}
          {x.estado === 'em_curso' && <span className="t-st">em curso</span>}
          {x.tipo && <span className="t-st">{TIPOS[x.tipo]?.t}</span>}
          {!sem.includes('projeto') && x.projeto ? <span className="t-p"><span className="dot" style={{ background: cor }} />{x.projeto}</span> : !sem.includes('area') && x.area ? <span className="t-p"><AreaIcon id={x.area} s={13} />{x.area}</span> : null}
          {x.repetir && <Icon n="repeat" s={13} />}
        </small>
      </button>
      {right}
    </li>
  )
}

export default function Tasks () {
  const D = useData(); const t = today(); const projects = useProjects(); const areasL = useAreas()
  const empty = () => ({ titulo: '', data: t, area: D.area || ls.get('t:area', ''), projeto: '', prioridade: 0, hora: null, repetir: '', pontos: 1, tipo: '' })
  const [f, setF] = useState(empty)
  const [opts, setOpts] = useState(false)
  const [g, setG] = useState(() => ls.get('t:group', 'data'))
  const [edit, setEdit] = useState(null)
  const set = (k, v) => setF(x => ({ ...x, ...marca(k, v) }))
  const L = lida(f, t)
  const [lista, setListaRaw] = useState(() => ls.get('t:lista', 'todas'))
  const setLista = v => { setListaRaw(v); ls.set('t:lista', v) }
  const T = D.tarefas.filter(x => ativa(x) && (!D.area || x.area === D.area))
  const abertasAll = T.filter(x => !x.feito)
  const LISTAS = [
    ['todas', 'Todas', abertasAll],
    ['hoje', 'Hoje', abertasAll.filter(x => x.data && x.data <= t)],
    ['agendadas', 'Agendadas', abertasAll.filter(x => x.data && x.data > t)],
    ['semdata', 'Sem data', abertasAll.filter(x => !x.data)]
  ]
  const abertas = LISTAS.find(x => x[0] === lista)?.[2] || abertasAll
  const feitasHoje = T.filter(x => x.feito && x.feito_em && diaDe(x.feito_em) === t)
  const sortT = (a, b) => (a.data || '9999').localeCompare(b.data || '9999') || (a.hora || '99').localeCompare(b.hora || '99') || b.prioridade - a.prioridade

  async function add (e) {
    e.preventDefault(); const { percebi, ...row } = soLinha(L); const titulo = row.titulo.trim(); if (!titulo) return
    try { await D.addTarefa({ ...row, titulo }); ls.set('t:area', f.area); setF({ ...empty(), area: f.area, projeto: f.projeto }); setOpts(false) } catch (er) { toast('Não guardei: ' + er.message) }
  }

  // grupos
  let groups
  if (g === 'area') groups = [...areasL, { id: '', e: '📥' }].map(a => ({ k: a.id || 'sem', t: <><AreaIcon id={a.id} /> {a.id || 'Sem área'}</>, R: abertas.filter(x => (x.area || '') === a.id).sort(sortT) })).filter(x => x.R.length)
  else if (g === 'projeto') groups = projects.map(p => ({ k: p, t: pname(p), col: p ? pcol(p) : 'var(--card-3)', R: abertas.filter(x => (x.projeto || '') === p).sort(sortT) })).filter(x => x.R.length)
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

  return (
    <Section id="tarefas" title="Tarefas" right={abertas.length || ''}>
      <form className="t-add" onSubmit={add}>
        <input value={f.titulo} onChange={e => set('titulo', e.target.value)} onFocus={() => setOpts(true)} placeholder="Ex.: Dentista amanhã às 15h" aria-label="Nova tarefa" />
        <button className="ibtn" type="submit" aria-label="Adicionar"><Icon n="plus" /></button>
      </form>
      <Percebi f={f} L={L} set={set} />
      {opts && <Fields f={L} set={set} projects={projects} />}
      <div className="chips scroll t-lst">{LISTAS.map(([k, l, R]) => <button key={k} type="button" className="chip" aria-pressed={lista === k} onClick={() => setLista(k)}>{l} <b className="num">{R.length}</b></button>)}</div>
      <div className="t-bar">
        <Pop label={<>Por {GROUPS.find(x => x[0] === g)[1]} <Icon n="down" s={14} /></>} value={g} onChange={v => { setG(v); ls.set('t:group', v) }} options={GROUPS.map(([v, l]) => [v, 'Por ' + l])} />
        {atrasadasN(abertas, t) > 0 && <span className="hint neg">{atrasadasN(abertas, t)} atrasada{atrasadasN(abertas, t) > 1 ? 's' : ''} · −{Math.abs(LIFE_PTS.tarefaAtrasada)} cada</span>}
      </div>
      {groups.map(x => (
        <div key={x.k} className="t-grp">
          <h3 className={'sub-h' + (x.neg ? ' neg' : '')}>{x.col && <span className="dot" style={{ background: x.col }} />} {x.t} <small>{x.R.length || ''}</small></h3>
          {x.R.length ? <ul className="tasks">{x.R.map(y => <TaskRow key={y.id} x={y} onOpen={setEdit} sem={[g, D.area && 'area']} />)}</ul> : <p className="empty">Nada para hoje.</p>}
        </div>
      ))}
      {feitasHoje.length > 0 && <div className="t-grp"><h3 className="sub-h">Feitas hoje <small>{feitasHoje.length}</small></h3><ul className="tasks">{feitasHoje.map(y => <TaskRow key={y.id} x={y} onOpen={setEdit} sem={[g, D.area && 'area']} />)}</ul></div>}
      {edit && <TaskSheet x={edit} onClose={() => setEdit(null)} />}
    </Section>
  )
}
const atrasadasN = (A, t) => A.filter(x => x.data && x.data < t).length

/** folha de edição de uma tarefa */
export function TaskSheet ({ x, onClose }) {
  const D = useData(); const projects = useProjects()
  const [f, setF] = useState({ titulo: x.titulo, data: x.data, area: x.area || '', projeto: x.projeto || '', prioridade: x.prioridade || 0, hora: x.hora, repetir: x.repetir || '', pontos: x.pontos, tipo: x.tipo || '', estado: x.estado || (x.feito ? 'feita' : ''), nota: x.nota || '' })
  const set = (k, v) => setF(o => ({ ...o, [k]: v }))
  async function save () { const { pickDate, pickHora, ...p } = f; if (!p.titulo.trim()) return; const feito = p.estado === 'feita'; try { await D.updateTarefa(x.id, { ...p, titulo: p.titulo.trim(), feito, feito_em: feito ? (x.feito_em || new Date().toISOString()) : null }); onClose() } catch (e) { toast('Não guardei: ' + e.message) } }
  async function del () { try { await D.removeTarefa(x.id); onClose(); toast('Tarefa apagada.', () => { const { id, ...rest } = x; return D.addTarefa(rest) }) } catch (e) { toast('Não apaguei: ' + e.message) } }
  return (
    <Sheet title="Tarefa" onClose={onClose}>
      <label className="field">Nome<input value={f.titulo} onChange={e => set('titulo', e.target.value)} /></label>
      <Fields f={f} set={set} projects={projects} full />
      <label className="field" style={{ marginTop: 10 }}>Notas<textarea rows={3} value={f.nota} onChange={e => set('nota', e.target.value)} placeholder="Detalhes, links, o que falta…" /></label>
      <div className="row2" style={{ marginTop: 14 }}><button className="btn neg" type="button" onClick={del}>Apagar</button><button className="btn primary" type="button" onClick={save}>Guardar</button></div>
    </Sheet>
  )
}

/** folha rápida para criar uma tarefa (usada na Início e nos projetos) */
export function NewTaskSheet ({ onClose, preset = {} }) {
  const D = useData(); const projects = useProjects(); const t = today()
  const [f, setF] = useState({ titulo: '', data: t, area: D.area || '', projeto: '', prioridade: 0, hora: null, repetir: '', pontos: 1, tipo: '', ...preset })
  const set = (k, v) => setF(x => ({ ...x, ...marca(k, v) })); const L = lida(f, t)
  async function save (e) { e?.preventDefault(); const { percebi, ...row } = soLinha(L); const titulo = row.titulo.trim(); if (!titulo) return toast('Escreve a tarefa.'); try { await D.addTarefa({ ...row, titulo }); toast(f.tipo ? 'Prazo guardado.' : 'Tarefa criada.'); onClose() } catch (er) { toast('Não guardei: ' + er.message) } }
  return (
    <Sheet title={preset.tipo ? 'Novo prazo' : 'Nova tarefa'} onClose={onClose}>
      <form onSubmit={save}><label className="field">{preset.tipo ? 'O quê' : 'Tarefa'}<input autoFocus value={f.titulo} onChange={e => set('titulo', e.target.value)} placeholder={preset.tipo ? 'Exame de Estatística, entrega do relatório…' : 'Ex.: Dentista amanhã às 15h'} /></label></form>
      <Percebi f={f} L={L} set={set} />
      <Fields f={L} set={set} projects={projects} />
      <button className="btn primary" type="button" style={{ width: '100%', marginTop: 12 }} onClick={save}>Guardar</button>
    </Sheet>
  )
}
export { useProjects, pcol }
