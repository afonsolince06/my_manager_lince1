import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { useData } from '../lib/store.jsx'
import { diasEntre, faltamTxt, ativa, prazos } from '../lib/hub.js'
import { parseNote, toggleLine, checkCount } from '../lib/notes.js'
import { diaHoje as today, fmtD } from '../lib/format.js'
import { Icon, Section, Sheet, toast } from '../components/ui.jsx'
import { AreaBar, AreaIcon, useAreas } from '../components/Areas.jsx'
import Deadlines from '../components/Deadlines.jsx'
import { NewTaskSheet, TaskRow, TaskSheet, pcolBase } from '../components/Tasks.jsx'

export const ESTADOS_P = { por_comecar: { t: 'Por começar' }, em_curso: { t: 'Em curso' }, pausa: { t: 'Em pausa' }, entregue: { t: 'Entregue' }, arquivado: { t: 'Arquivado' } }
export const CORES = ['#BCE1FF', '#7fb4ff', '#9887ef', '#d9d1fb', '#f6c9d9', '#e24d8b', '#ff9a90', '#ffd3c2', '#f0c35a', '#f7e3b5', '#86d993', '#c6efdc', '#00a888', '#8a8784']
const corDe = p => p.cor || pcolBase(p.nome)

export function progresso (p, tarefas) {
  const T = tarefas.filter(t => t.projeto === p.nome && ativa(t))
  const n = checkCount(p.nota)
  const feitas = T.filter(t => t.feito).length + n.feitas, total = T.length + n.total
  return { feitas, total, pct: total ? feitas / total : (p.estado === 'entregue' ? 1 : 0), abertas: T.filter(t => !t.feito).length }
}

/** passo seguinte: a tarefa aberta com data mais próxima ou, sem tarefas, o primeiro ponto da checklist */
export function proximo (p, tarefas) {
  const T = tarefas.filter(t => t.projeto === p.nome && ativa(t) && !t.feito).sort((a, b) => (a.data || '9999').localeCompare(b.data || '9999') || (b.prioridade || 0) - (a.prioridade || 0))
  return T[0]?.titulo || parseNote(p.nota || '').find(l => l.t === 'check' && !l.ok)?.txt || ''
}

export function ProjectCard ({ p, semArea }) {
  const D = useData(); const t = today(); const pr = progresso(p, D.tarefas)
  const f = p.prazo ? diasEntre(t, p.prazo) : null
  const fechado = ['entregue', 'arquivado'].includes(p.estado); const px = !fechado && proximo(p, D.tarefas)
  return (
    <Link to={'/projetos/' + p.id} className={'pcard' + (fechado ? ' fim' : '') + (p.estado === 'pausa' ? ' pausa' : '')} style={{ '--pc': corDe(p) }}>
      <span className="pc-h"><span>{semArea ? ESTADOS_P[p.estado]?.t : <><AreaIcon id={p.area} s={14} />{p.area || 'Sem área'}</>}</span>{f != null && !fechado ? <span className={'pc-f' + (f <= 7 ? ' ja' : '')}>{f < 0 ? `${-f} ${f === -1 ? 'dia' : 'dias'} de atraso` : faltamTxt(f)}</span> : !semArea && <span className="pc-f">{ESTADOS_P[p.estado]?.t}</span>}</span>
      <b className="pc-n">{p.nome}</b>
      {px && <span className="pc-x">A seguir: {px}</span>}
      <span className="pc-p"><span className="track"><i style={{ width: pr.pct * 100 + '%' }} /></span><small className="num">{pr.total ? `${pr.feitas}/${pr.total}` : 'sem passos'}</small></span>
    </Link>
  )
}

export default function Projects () {
  const D = useData(); const areas = useAreas()
  const [novo, setNovo] = useState(false); const [nota, setNota] = useState(null); const [tarefa, setTarefa] = useState(null)
  const [ver, setVer] = useState('ativos')
  const [sp, setSp] = useSearchParams()
  useEffect(() => { // atalhos: ?novo=1 abre um projeto novo; ?nota=novo ou ?nota=<id> abre uma nota
    if (sp.get('novo')) setNovo(true)
    const nq = sp.get('nota'); if (nq) setNota(nq === 'novo' ? { id: null, titulo: '', corpo: '', area: D.area || '' } : D.notas.find(x => String(x.id) === nq) || null)
    if (sp.get('novo') || nq) setSp({}, { replace: true })
  }, [sp])
  const P = D.projetos.filter(p => (!D.area || p.area === D.area) && (ver === 'todos' ? true : ver === 'entregues' ? ['entregue', 'arquivado'].includes(p.estado) : !['entregue', 'arquivado'].includes(p.estado)))
  const pz = prazos(D.tarefas.filter(x => !D.area || x.area === D.area), D.projetos.filter(p => !D.area || p.area === D.area), today(), 45)
  const N = D.notas.filter(n => !D.area || n.area === D.area)
  const grupos = [...areas, { id: '' }].map(a => ({ a, P: P.filter(p => (p.area || '') === a.id).sort((x, y) => (x.prazo || '9999').localeCompare(y.prazo || '9999')) })).filter(g => g.P.length)
  return (
    <>
      <header className="top"><div className="top-r1"><h1 className="ptitle">Projetos</h1><button className="ibtn primary" type="button" aria-label="Novo projeto" onClick={() => setNovo(true)}><Icon n="plus" /></button></div><AreaBar /></header>
      <Deadlines L={pz} onTask={setTarefa} />
      <div className="chips">{[['ativos', 'Ativos'], ['entregues', 'Entregues'], ['todos', 'Todos']].map(([k, l]) => <button key={k} type="button" className="chip" aria-pressed={ver === k} onClick={() => setVer(k)}>{l}</button>)}</div>
      {!P.length && <section className="card"><p className="empty" style={{ marginTop: 0 }}>Ainda não tens projetos {D.area ? 'em ' + D.area : ''} {ver !== 'ativos' ? '' : 'ativos'}.</p><p className="note">Cria um para cada cadeira, trabalho de grupo ou projeto da JDC. Lá dentro vais atualizando o estado, o prazo, as tarefas e as notas.</p><button className="btn primary" type="button" style={{ width: '100%', marginTop: 12 }} onClick={() => setNovo(true)}>Criar projeto</button></section>}
      {grupos.map(g => (
        <Section plain key={g.a.id || 'sem'} id={'proj:' + (g.a.id || 'sem')} title={<><AreaIcon id={g.a.id} s={18} /> {g.a.id || 'Sem área'}</>} right={g.P.length}>
          <div className="pgrid">{g.P.map(p => <ProjectCard key={p.id} p={p} semArea />)}</div>
        </Section>
      ))}
      <Section plain id="notas" title="Notas soltas" right={N.length || ''}>
        {!N.length && <p className="empty" style={{ marginTop: 0 }}>Ideias, atas de reuniões da JDC, apontamentos. Linhas que começam por "- [ ]" viram checklist.</p>}
        <ul className="nlist">{N.map(n => { const c = checkCount(n.corpo); return <li key={n.id}><button type="button" onClick={() => setNota(n)}><b>{n.titulo || 'Sem título'}</b><span className="n-p">{parseNote(n.corpo).filter(l => l.txt.trim()).slice(0, 4).map(l => <span key={l.i} className={l.ok ? 'ok' : ''}>{l.t === 'check' && <i aria-hidden="true" />}{l.txt}</span>)}</span><small>{n.area || 'Sem área'} · {fmtD(n.editado.slice(0, 10))}{c.total ? ` · ${c.feitas}/${c.total} feitas` : ''}</small></button></li> })}</ul>
        <button className="btn" type="button" style={{ width: '100%', marginTop: 10 }} onClick={() => setNota({ id: null, titulo: '', corpo: '', area: D.area || '' })}>Nova nota</button>
      </Section>
      {tarefa && <TaskSheet x={tarefa} onClose={() => setTarefa(null)} />}
      {novo && <ProjectSheet onClose={() => setNovo(false)} />}
      {nota && <NoteSheet n={nota} onClose={() => setNota(null)} />}
    </>
  )
}

export function ProjectSheet ({ p, onClose }) {
  const D = useData(); const areas = useAreas(); const nav = useNavigate()
  const [f, setF] = useState({ nome: p?.nome || '', area: p?.area ?? (D.area || 'Universidade'), estado: p?.estado || 'em_curso', prazo: p?.prazo || '', cor: p?.cor || '' })
  const set = (k, v) => setF(x => ({ ...x, [k]: v }))
  async function save () {
    const nome = f.nome.trim(); if (!nome) return toast('Dá um nome ao projeto.')
    if (D.projetos.some(x => x.nome === nome && x.id !== p?.id)) return toast('Já tens um projeto com esse nome.')
    const row = { ...f, nome, prazo: f.prazo || null }
    try {
      if (p) {
        await D.updateProjeto(p.id, row)
        if (p.nome !== nome) for (const t of D.tarefas.filter(t => t.projeto === p.nome)) await D.updateTarefa(t.id, { projeto: nome })
        onClose()
      } else { const n = await D.addProjeto(row); onClose(); nav('/projetos/' + n.id) }
    } catch (e) { toast('Não guardei: ' + e.message) }
  }
  return (
    <Sheet title={p ? 'Editar projeto' : 'Novo projeto'} onClose={onClose}>
      <label className="field">Nome<input value={f.nome} onChange={e => set('nome', e.target.value)} placeholder="Ex.: Trabalho de Bases de Dados" autoFocus={!p} /></label>
      <p className="note" style={{ marginTop: 0 }}>Área</p>
      <div className="chips">{areas.map(a => <button key={a.id} type="button" className="chip" aria-pressed={f.area === a.id} onClick={() => set('area', a.id)}><AreaIcon id={a.id} s={15} /> {a.id}</button>)}</div>
      <p className="note" style={{ marginTop: 0 }}>Estado</p>
      <div className="chips">{Object.entries(ESTADOS_P).map(([k, x]) => <button key={k} type="button" className="chip" aria-pressed={f.estado === k} onClick={() => set('estado', k)}>{x.t}</button>)}</div>
      <label className="field">Prazo (opcional)<input type="date" value={f.prazo || ''} onChange={e => set('prazo', e.target.value)} /></label>
      <p className="note" style={{ marginTop: 0 }}>Cor</p>
      <div className="colors">{CORES.map(c => <button key={c} type="button" aria-label={'Cor ' + c} aria-pressed={(f.cor || pcolBase(f.nome || 'x')) === c} style={{ background: c }} onClick={() => set('cor', c)} />)}</div>
      <button className="btn primary" type="button" style={{ width: '100%', marginTop: 14 }} onClick={save}>Guardar</button>
    </Sheet>
  )
}

// texto com checklist que se pode marcar diretamente
export function NoteView ({ txt, onToggle }) {
  const L = parseNote(txt)
  if (!txt.trim()) return null
  return (
    <div className="nview">{L.map(l => l.t === 'check'
      ? <button key={l.i} type="button" className={'n-ck' + (l.ok ? ' ok' : '')} onClick={() => onToggle(l.i)}><span className="chk" aria-hidden="true">{l.ok && <Icon n="check" s={14} />}</span>{l.txt}</button>
      : l.t === 'h' ? <h4 key={l.i}>{l.txt}</h4> : l.t === 'li' ? <p key={l.i} className="n-li">• {l.txt}</p> : l.t === 'br' ? <div key={l.i} className="n-br" /> : <p key={l.i}>{l.txt}</p>)}</div>
  )
}

function NoteSheet ({ n, onClose }) {
  const D = useData(); const areas = useAreas()
  const [f, setF] = useState({ titulo: n.titulo, corpo: n.corpo, area: n.area || '' })
  const [edit, setEdit] = useState(!n.id)
  async function save () { try { if (n.id) await D.updateNota(n.id, f); else if (f.titulo.trim() || f.corpo.trim()) await D.addNota(f); onClose() } catch (e) { toast('Não guardei: ' + e.message) } }
  async function del () { try { await D.removeNota(n.id); onClose(); toast('Nota apagada.', () => D.addNota({ titulo: n.titulo, corpo: n.corpo, area: n.area })) } catch (e) { toast('Não apaguei: ' + e.message) } }
  return (
    <Sheet title={n.id ? 'Nota' : 'Nova nota'} onClose={save}>
      <input className="n-title" value={f.titulo} onChange={e => setF(x => ({ ...x, titulo: e.target.value }))} placeholder="Título" aria-label="Título" />
      <div className="chips">{[{ id: '' }, ...areas].map(a => <button key={a.id || 'sem'} type="button" className="chip" aria-pressed={f.area === a.id} onClick={() => setF(x => ({ ...x, area: a.id }))}><AreaIcon id={a.id} s={15} /> {a.id || 'Sem área'}</button>)}</div>
      {edit
        ? <NoteEditor value={f.corpo} onChange={v => setF(x => ({ ...x, corpo: v }))} />
        : <><NoteView txt={f.corpo} onToggle={i => setF(x => ({ ...x, corpo: toggleLine(x.corpo, i) }))} /><button className="linkbtn" type="button" onClick={() => setEdit(true)}>Editar texto</button></>}
      <div className="row2" style={{ marginTop: 14 }}>{n.id ? <button className="btn neg" type="button" onClick={del}>Apagar</button> : <button className="btn" type="button" onClick={onClose}>Cancelar</button>}<button className="btn primary" type="button" onClick={save}>Guardar</button></div>
    </Sheet>
  )
}

export function NoteEditor ({ value, onChange, rows = 8 }) {
  const addCheck = () => onChange((value && !value.endsWith('\n') ? value + '\n' : value) + '- [ ] ')
  return (
    <>
      <textarea className="n-area" rows={rows} value={value} onChange={e => onChange(e.target.value)} placeholder={'Escreve à vontade.\n- [ ] coisa por fazer\n# Título'} />
      <div className="chips"><button type="button" className="chip" onClick={addCheck}><Icon n="check" s={15} /> Checklist</button><button type="button" className="chip" onClick={() => onChange((value ? value + '\n' : '') + '# ')}>Título</button></div>
    </>
  )
}

export function ProjectPage () {
  const { id } = useParams(); const D = useData(); const t = today(); const nav = useNavigate()
  const p = D.projetos.find(x => String(x.id) === id)
  const [edit, setEdit] = useState(false); const [nt, setNt] = useState(false); const [tarefa, setTarefa] = useState(null)
  const [nota, setNota] = useState(null); const [editNota, setEditNota] = useState(false)
  const T = useMemo(() => p ? D.tarefas.filter(x => x.projeto === p.nome && ativa(x)).sort((a, b) => (a.feito - b.feito) || (a.data || '9999').localeCompare(b.data || '9999')) : [], [D.tarefas, p])
  if (!p) return <><header className="top"><div className="top-r1"><Link className="ibtn ghost" to="/projetos" aria-label="Voltar"><Icon n="left" /></Link><h1 className="ptitle">Projeto</h1><span /></div></header><p className="empty">Este projeto já não existe.</p></>
  const pr = progresso(p, D.tarefas); const cor = corDe(p)
  const txt = nota ?? p.nota
  const f = p.prazo ? diasEntre(t, p.prazo) : null
  async function saveNota (v) { try { await D.updateProjeto(p.id, { nota: v }); setNota(null) } catch (e) { toast('Não guardei: ' + e.message) } }
  async function setEstado (k) { try { await D.updateProjeto(p.id, { estado: k }); toast('Estado: ' + ESTADOS_P[k].t) } catch (e) { toast('Não guardei: ' + e.message) } }
  async function del () { if (T.length) return toast('Primeiro arquiva o projeto ou apaga as tarefas dele.'); try { await D.removeProjeto(p.id); nav('/projetos') } catch (e) { toast('Não apaguei: ' + e.message) } }
  return (
    <>
      <header className="top"><div className="top-r1"><Link className="ibtn ghost" to="/projetos" aria-label="Voltar"><Icon n="left" /></Link><h1 className="ptitle ell">{p.nome}</h1><button className="ibtn" type="button" aria-label="Editar projeto" onClick={() => setEdit(true)}><Icon n="edit" /></button></div></header>
      <section className="card hero phero" style={{ '--pc': cor }}>
        <div className="he-t"><p className="lbl"><AreaIcon id={p.area} /> {p.area || 'Sem área'}</p>{p.prazo && <span className="he-b">{fmtD(p.prazo)} · {f < 0 ? `passou há ${-f} ${f === -1 ? 'dia' : 'dias'}` : faltamTxt(f)}</span>}</div>
        <p className="hero-n"><span className="big num">{Math.round(pr.pct * 100)}<span className="cents">%</span></span></p>
        <span className="track"><i style={{ width: pr.pct * 100 + '%' }} /></span>
        <p className="he-s">{pr.total ? `${pr.feitas} de ${pr.total} passos feitos` : 'Ainda sem passos'}</p>
        <div className="chips">{Object.entries(ESTADOS_P).map(([k, x]) => <button key={k} type="button" className="chip" aria-pressed={p.estado === k} onClick={() => setEstado(k)}>{x.t}</button>)}</div>
      </section>
      <div className="cols"><div className="col">
      <Section id="p-tarefas" title="Tarefas" right={pr.abertas || ''}>
        {!T.length && <p className="empty" style={{ marginTop: 0 }}>Sem tarefas. Acrescenta os próximos passos, entregas ou o exame.</p>}
        <ul className="tasks">{T.map(x => <TaskRow key={x.id} x={x} onOpen={setTarefa} sem={['projeto', 'area']} />)}</ul>
        <button className="btn" type="button" style={{ width: '100%', marginTop: 10 }} onClick={() => setNt(true)}>Nova tarefa</button>
      </Section>
      </div><div className="col">
      <Section id="p-notas" title="Notas" right={checkCount(txt).total ? `${checkCount(txt).feitas}/${checkCount(txt).total}` : ''}>
        {editNota
          ? <><NoteEditor value={txt} onChange={setNota} /><div className="row2"><button className="btn" type="button" onClick={() => { setNota(null); setEditNota(false) }}>Cancelar</button><button className="btn primary" type="button" onClick={async () => { await saveNota(txt); setEditNota(false) }}>Guardar</button></div></>
          : <>{txt.trim() ? <NoteView txt={txt} onToggle={i => saveNota(toggleLine(txt, i))} /> : <p className="empty" style={{ marginTop: 0 }}>Apontamentos, decisões do grupo, links, checklist.</p>}<button className="btn" type="button" style={{ width: '100%', marginTop: 10 }} onClick={() => setEditNota(true)}>{txt.trim() ? 'Editar notas' : 'Escrever notas'}</button></>}
      </Section>
      </div></div>
      {tarefa && <TaskSheet x={tarefa} onClose={() => setTarefa(null)} />}
      <button className="linkbtn neg" type="button" style={{ margin: '16px auto', display: 'block' }} onClick={del}>Apagar projeto</button>
      {edit && <ProjectSheet p={p} onClose={() => setEdit(false)} />}
      {nt && <NewTaskSheet preset={{ area: p.area, projeto: p.nome, data: null }} onClose={() => setNt(false)} />}
    </>
  )
}
