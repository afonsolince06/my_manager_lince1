import { useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams, Link } from 'react-router-dom'
import { useData, toRow, ls } from '../lib/store.jsx'
import { parse, patch, isCorrection, looksQuestion, parseQuestion, INTERNO, CONTAS, otherAcc, arrow } from '../lib/parser.js'
import { CATS, SPEND_CATS, cat, catName } from '../lib/categories.js'
import { efeito, summary } from '../lib/model.js'
import { cents, eur, eurS, fmtD, isoDay, norm, today } from '../lib/format.js'
import { CatTile, Icon, Seg, toast } from '../components/ui.jsx'
import { intent, pedidoTarefa, planoMsg, semanaTxt, focoTxt, prazosTxt } from '../lib/assist.js'
import { useEventos } from '../lib/useCalendar.js'
import { diaHoje } from '../lib/format.js'
import { porDia } from '../lib/hub.js'
import { useNavigate } from 'react-router-dom'
import Me from '../components/Me.jsx'
import EditSheet from '../components/EditSheet.jsx'
import CatPick from '../components/CatPick.jsx'
import { TaskSheet } from '../components/Tasks.jsx'
import { lerTarefa } from '../lib/quando.js'
import { frequentes } from '../lib/frequentes.js'

const QUICK = [['spark', 'Planeia o meu dia'], ['target', 'Em que me devo focar?'], ['clock', 'Próximos prazos'], ['chart', 'Resumo da semana'], ['car', 'Quanto gastei em TVDE este mês?'], ['dice', 'Saldo das apostas?']]

function PlanCard ({ m, onApply }) {
  const nav = useNavigate()
  if (!m.blocos.length) return <div className="bub bot">Não tens tarefas para hoje nem eventos para o resto do dia. Queres criar algumas? Diz-me ou usa a Início › Nova tarefa.</div>
  const sug = m.blocos.filter(b => b.sugerido)
  return (
    <div className="xcard plan">
      <div className="xc-top"><span className="k">O teu dia, planeado</span><span className="pill-n">{m.blocos.length} blocos</span></div>
      <ul className="pl">{m.blocos.map((b, i) => <li key={i} className={b.tipo}><span className="num">{b.h}</span><i /><span><b>{b.titulo}</b><small>{b.tipo === 'evento' ? `até ${b.hFim} · calendário` : b.sugerido ? `${b.hFim} · sugerido${b.prioridade ? ' · prioridade ' + ['', 'baixa', 'média', 'alta'][b.prioridade] : ''}` : 'hora marcada'}</small></span></li>)}</ul>
      {m.sobra.length > 0 && <p className="note">Não coube hoje: {m.sobra.join(', ')}.</p>}
      {m.state === 'applied' ? <p className="ok">✓ Horas guardadas nas tarefas.</p> : (
        <div className="xc-acts">
          <button type="button" className="btn" onClick={() => nav('/dia')}>Ajustar</button>
          {sug.length > 0 && <button type="button" className="btn primary" onClick={onApply}>Pôr estas horas</button>}
        </div>
      )}
    </div>
  )
}

const SUGS = ['Uber 7,40 noite', 'Entrada 120 mesada', 'Recebi 6 da Ana do jantar', 'Lembra-me de ligar ao dentista amanhã às 15h', 'Quanto gastei em Uber este mês?']
const store = { get: () => { try { return JSON.parse(sessionStorage.getItem('chat') || '[]') } catch { return [] } }, set: v => { try { sessionStorage.setItem('chat', JSON.stringify(v.slice(-40))) } catch {} } }

// já guardado: mostra o movimento como está agora e, ao tocar, abre a edição desse mesmo movimento
function AddedCard ({ m, r, onOpen }) {
  if (!r) return <div className="xcard done muted">Apagado: {m.o.desc}</div>
  const tr = r.fluxo2 === 'interno' && m.o.to
  return (
    <button type="button" className="xcard done" onClick={onOpen} aria-label={`Editar ${r.descricao}`}>
      <Icon n="check" s={18} /><span>Adicionado: {r.descricao}<small>{fmtD(r.data)} · toca para editar</small></span>
      <b className={'num ' + (!tr && r.valor_c > 0 ? 'pos' : '')}>{(tr ? '' : r.valor_c > 0 ? '+' : '−') + eur(Math.abs(r.valor_c))}</b><Icon n="edit" s={16} />
    </button>
  )
}

// tarefa criada a partir da conversa: mostra-a como está agora; tocar abre a edição
function TaskCard ({ t, onOpen }) {
  if (!t) return <div className="xcard done muted">Tarefa apagada</div>
  const h = diaHoje(); const am = new Date(h + 'T12:00'); am.setDate(am.getDate() + 1)
  const q = !t.data ? 'sem data' : t.data === h ? 'hoje' : t.data === isoDay(am) ? 'amanhã' : fmtD(t.data)
  return <button type="button" className="xcard done" onClick={onOpen} aria-label={`Editar ${t.titulo}`}><Icon n="check" s={18} /><span>Tarefa criada: {t.titulo}<small>{q}{t.hora ? ' às ' + t.hora : ''} · toca para editar</small></span><Icon n="edit" s={16} /></button>
}

function Card ({ m, onChange, onAdd, onCancel, pessoas }) {
  const o = m.o; const [edit, setEdit] = useState(false)
  const tr = o.cat === INTERNO
  const set = (k, v) => {
    const n = { ...o, [k]: v, ...(k === 'cat' ? { sub: '' } : {}) }
    if (k === 'cat' && v === INTERNO) { n.io = 'out'; if (!n.to || n.to === n.acc) n.to = otherAcc(n.acc); n.desc = arrow(n.acc || 'Revolut', n.to) }
    if ((k === 'acc' || k === 'to') && tr) { if (n.acc === n.to) n[k === 'acc' ? 'to' : 'acc'] = o[k]; if (!o.desc || o.desc === arrow(o.acc, o.to)) n.desc = arrow(n.acc, n.to) }
    onChange(n)
  }
  const swap = () => onChange({ ...o, acc: o.to, to: o.acc, desc: !o.desc || o.desc === arrow(o.acc, o.to) ? arrow(o.to, o.acc) : o.desc })
  const c = cents(o.val)
  const subs = cat(o.cat).subs
  if (m.state === 'added') return <div className="xcard done"><Icon n="check" s={18} /> Adicionado: {o.desc} <b className={'num ' + (tr ? '' : o.io === 'in' ? 'pos' : '')}>{(tr ? '' : o.io === 'in' ? '+' : '−') + eur(c)}</b></div>
  if (m.state === 'cancelled') return <div className="xcard done muted">Cancelado: {o.desc}</div>
  return (
    <div className="xcard">
      <div className="xc-top">
        <span className="k">{tr ? 'Entre as tuas contas' : o.io === 'in' ? 'Entrada (recebeste)' : 'Saída (gastaste)'}</span>
        <button type="button" className="linkbtn" onClick={() => (tr ? swap() : set('io', o.io === 'in' ? 'out' : 'in'))}>{tr ? 'inverter' : 'trocar'}</button>
      </div>
      <div className="xc-main"><CatTile id={o.cat} size={42} /><span className="xc-d">{o.desc || '—'}</span><b className={'num ' + (!tr && o.io === 'in' ? 'pos' : '')}>{c ? (tr ? '' : o.io === 'in' ? '+' : '−') + eur(c) : 'falta o valor'}</b></div>
      {tr
        ? <div className="xc-flow">
          <span><small>Saída</small><b>{o.acc || 'conta?'}</b><em className="num">−{c ? eur(c) : '…'}</em></span>
          <span className="xc-arr" aria-hidden="true">→</span>
          <span><small>Entrada</small><b>{o.to || 'conta?'}</b><em className="num pos">+{c ? eur(c) : '…'}</em></span>
        </div>
        : null}
      <div className="xc-meta">{catName(o.cat)}{o.sub ? ' › ' + o.sub : ''} · {o.d === today() ? 'hoje' : fmtD(o.d)}{tr ? '' : ' · ' + (o.acc || 'conta?')}{o.who ? ' · ' + o.who : ''}</div>
      {o.who && o.cat === 'Transferências & Grupo' && (
        <div className="xc-ask">
          <p className="note" style={{ margin: '8px 0 0' }}>Para que foi? Assim conta no teu gasto certo.</p>
          <CatPick value="" so={SPEND_CATS.map(x => x.id)} onChange={v => set('cat', v)} />
        </div>
      )}
      {edit && (
        <div className="xc-edit">
          {!tr && <Seg small value={o.io} onChange={v => set('io', v)} options={[['out', 'Saída'], ['in', 'Entrada']]} />}
          <div className="grid2">
            <label className="field">Valor<input inputMode="decimal" value={o.val || ''} onChange={e => set('val', e.target.value)} /></label>
            <label className="field">Data<input type="date" value={o.d} onChange={e => set('d', e.target.value)} /></label>
          </div>
          <label className="field">Descrição<input value={o.desc} onChange={e => set('desc', e.target.value)} /></label>
          <CatPick value={o.cat} onChange={v => set('cat', v)} />
          {tr && (
            <div className="grid2">
              <label className="field">Sai de<select value={o.acc || 'Revolut'} onChange={e => set('acc', e.target.value)}>{CONTAS.map(a => <option key={a}>{a}</option>)}</select></label>
              <label className="field">Entra em<select value={o.to || 'Santander'} onChange={e => set('to', e.target.value)}>{CONTAS.map(a => <option key={a}>{a}</option>)}</select></label>
            </div>
          )}
          {subs.length > 0 && <div className="chips">{subs.map(s => <button key={s} type="button" className="chip" aria-pressed={o.sub === s} onClick={() => set('sub', o.sub === s ? '' : s)}>{s}</button>)}</div>}
          {!tr && <div className="grid2"><label className="field">Conta<select value={o.acc || 'Outra'} onChange={e => set('acc', e.target.value)}>{CONTAS.map(a => <option key={a}>{a}</option>)}</select></label><label className="field">Pessoa<input list="ppl2" value={o.who || ''} placeholder="opcional" onChange={e => set('who', e.target.value)} /><datalist id="ppl2">{pessoas.map(p => <option key={p} value={p} />)}</datalist></label></div>}
        </div>
      )}
      <div className="xc-acts">
        <button type="button" className="btn" onClick={onCancel}>Cancelar</button>
        <button type="button" className="btn" onClick={() => setEdit(e => !e)}>{edit ? 'Fechar' : 'Editar'}</button>
        <button type="button" className="btn primary" disabled={!c} onClick={onAdd}>Adicionar</button>
      </div>
    </div>
  )
}

export default function Assistant () {
  const D = useData()
  const cal = useEventos(D.prefs.calendarios || [])
  const [sp, setSp] = useSearchParams()
  const [msgs, setMsgsRaw] = useState(store.get)
  const setMsgs = f => setMsgsRaw(ms => { const v = typeof f === 'function' ? f(ms) : f; store.set(v); return v })
  const [text, setText] = useState('')
  const [rec, setRec] = useState(null)
  const end = useRef(null)
  const [editId, setEditId] = useState(null)
  const [editT, setEditT] = useState(null)
  const freq = useMemo(() => frequentes(D.all, today()), [D.all])
  const editRow = editId && D.all.find(r => r.id === editId)
  const ctx = { pessoas: D.pessoas, correcoes: D.correcoes }
  useEffect(() => { if (msgs.length) end.current?.scrollIntoView({ block: 'end' }) }, [msgs.length])
  useEffect(() => { // vindo de "Completar" (atalho sem valor)
    const id = +sp.get('inbox'); if (!id) return
    const w = D.inboxWait.find(x => x.id === id); if (!w) return
    setMsgs(ms => [...ms, { who: 'me', text: w.texto }, { who: 'card', o: { ...w.o, acc: w.o.acc || 'Outra' }, src: w.texto, inbox: id, state: 'pending' }])
    sp.delete('inbox'); setSp(sp, { replace: true })
  }, [sp, D.inboxWait])

  useEffect(() => { const q = sp.get('q'); if (!q) return; sp.delete('q'); setSp(sp, { replace: true }); setTimeout(() => send(q), 0) }, [sp])
  const pendingIdx = () => { for (let i = msgs.length - 1; i >= 0; i--) if (msgs[i].who === 'card' && msgs[i].state !== 'replaced') return msgs[i].state === 'pending' ? i : -1; return -1 }
  function answer (t) {
    const q = parseQuestion(t)
    const R = D.all.filter(r => r.estado !== 'no extrato' && r.fluxo2 !== 'interno' && (!q.from || (r.data >= q.from && r.data <= q.to)))
    if (q.kind === 'apostas') { const s = summary(R); return `Apostas ${q.label}: depositaste ${eur(s.apostasDep)}, levantaste ${eur(s.apostasLev)}. Líquido ${eurS(s.apostas)}.` }
    if (q.kind === 'resumo') { const s = summary(R); return `${q.label[0].toUpperCase() + q.label.slice(1)}: gastaste ${eur(s.gasto)}${s.cats[0] ? ` (mais em ${catName(s.cats[0].id)}, ${eur(s.cats[0].v)})` : ''}. Entrou ${eur(s.entrou)}. Apostas ${eurS(s.apostas)}.` }
    const terms = q.terms.filter(w => !['saldo', 'apostas'].includes(w))
    const pessoa = D.pessoas.find(p => terms.some(w => norm(p).startsWith(w)))
    if (q.kind === 'pessoa' || (pessoa && terms.length === 1)) {
      if (!pessoa) return 'Com quem? Ex.: «quanto me deve a Ana?»'
      const P = R.filter(r => r.pessoa === pessoa); const net = P.reduce((s, r) => s + r.valor_c, 0)
      return `Com ${pessoa} ${q.label}: ${net === 0 ? 'estão quites' : net > 0 ? `recebeste mais ${eur(net)} do que enviaste` : `enviaste mais ${eur(-net)} do que recebeste`} (${P.length} movimentos).`
    }
    if (!terms.length) { const s = summary(R); return q.io === 'in' ? `Entrou ${eur(s.entrou)} ${q.label}.` : `Gastaste ${eur(s.gasto)} ${q.label} (sem apostas nem amigos sem categoria).` }
    const hit = R.filter(r => { const h = norm([r.descricao, r.pessoa, catName(r.categoria), r.categoria, r.subcategoria].join(' ')); return terms.some(w => h.includes(w)) })
    if (!hit.length) return `Não encontrei movimentos com «${terms.join(' ')}» ${q.label}.`
    const v = q.io === 'in' ? hit.filter(r => r.valor_c > 0).reduce((s, r) => s + r.valor_c, 0) : -hit.reduce((s, r) => s + efeito(r), 0)
    const subs = {}; hit.forEach(r => { const k = r.subcategoria || r.descricao; subs[k] = (subs[k] || 0) - efeito(r) })
    const parts = Object.entries(subs).filter(([, x]) => x).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k, x]) => `${k} ${eur(x)}`).join(', ')
    return `${q.io === 'in' ? 'Recebeste' : 'Gastaste'} ${eur(v)} em ${terms.join(' e ')} ${q.label} (${hit.length} movimentos${parts && Object.keys(subs).length > 1 ? ': ' + parts : ''}).`
  }
  function personal (t) {
    const k = intent(t); if (!k) return null
    const hoje = diaHoje(); const now = new Date()
    if (k === 'plano') return planoMsg({ eventos: cal.ev.filter(e => e.dia === hoje), tarefas: D.tarefas, hoje, agoraMin: now.getHours() * 60 + now.getMinutes() })
    const rows = D.all.filter(r => r.estado !== 'no extrato')
    const pd = porDia(rows, D.orcamentos, hoje)
    if (k === 'semana') return { who: 'bot', text: semanaTxt({ rows, tarefas: D.tarefas, sono: D.sono, ctx: { tarefas: D.tarefas, rotinas: D.rotinas, feitos: D.feitos, rows, limiteDiaC: pd ? Math.round(pd.limite / 30) : 0 } }, hoje) }
    if (k === 'foco') return { who: 'bot', text: focoTxt({ tarefas: D.tarefas, projetos: D.projetos, hoje }) }
    return { who: 'bot', text: prazosTxt({ tarefas: D.tarefas, projetos: D.projetos, hoje }) }
  }
  async function applyPlan (i) {
    const m = msgs[i]; const hoje = diaHoje()
    try {
      for (const b of m.blocos.filter(b => b.sugerido && b.id)) await D.updateTarefa(b.id, { hora: b.h, data: hoje })
      setMsgs(ms => ms.map((x, j) => (j === i ? { ...x, state: 'applied' } : x))); toast('Horas guardadas.')
    } catch (e) { toast('Não guardei: ' + e.message) }
  }
  async function criarTarefa (t, texto) {
    const { titulo, data, hora } = lerTarefa(texto, diaHoje())
    try {
      const x = await D.addTarefa({ titulo, data: data || diaHoje(), hora: hora || null, area: D.area || '', projeto: '', prioridade: 0, repetir: '', pontos: 1, tipo: '' })
      setMsgs(ms => [...ms, { who: 'me', text: t }, { who: 'task', id: x.id }]); toast('Tarefa criada.', () => D.removeTarefa(x.id))
    } catch (e) { setText(t); toast('Não guardei: ' + e.message) }
  }
  // outra vez o mesmo gasto: abre o cartão já preenchido, com o valor da última vez
  const repetir = x => setMsgs(ms => [...ms, { who: 'card', o: { io: 'out', val: (x.v / 100).toFixed(2).replace('.', ','), d: today(), desc: x.desc, cat: x.cat, sub: x.sub, acc: x.conta, who: '' }, src: x.desc, state: 'pending' }])
  function send (raw) {
    const t = (raw ?? text).replace(/^[^\p{L}\d]+/u, '').trim(); if (!t) return
    setText('')
    const pt = pedidoTarefa(t); if (pt) { criarTarefa(t, pt); return }
    const pm = personal(t)
    if (pm) { setMsgs(ms => [...ms, { who: 'me', text: t }, pm]); return }
    const pi = pendingIdx()
    if (pi >= 0 && isCorrection(t, msgs[pi].o)) {
      const o = patch(t, msgs[pi].o, ctx)
      setMsgs(ms => [...ms, { who: 'me', text: t }, { ...ms[pi], o, src: ms[pi].src + ' · ' + t }].map((m, i) => (i === pi ? { ...m, state: 'replaced' } : m)))
      return
    }
    if (looksQuestion(t)) { setMsgs(ms => [...ms, { who: 'me', text: t }, { who: 'bot', text: answer(t) }]); return }
    const o = parse(t, ctx)
    if (!o.acc) o.acc = ls.get('ultimaConta', 'Revolut')
    setMsgs(ms => [...ms, { who: 'me', text: t }, { who: 'card', o, src: t, parsed: o.parsedDesc, state: 'pending' }])
  }
  async function add (i) {
    const m = msgs[i]
    try {
      const tr = m.o.cat === INTERNO && m.o.to && m.o.to !== m.o.acc
      const row = await D.add(toRow(tr ? { ...m.o, io: 'out', who: '' } : m.o, 'registo', m.src)); ls.set('ultimaConta', m.o.acc || 'Revolut')
      // entre contas: a saída numa conta e a entrada na outra, para os dois saldos baterem certo
      const row2 = tr ? await D.add(toRow({ ...m.o, io: 'in', acc: m.o.to, who: '' }, 'registo', m.src)) : null
      if (m.inbox) D.markInbox(m.inbox)
      if (m.parsed && (m.parsed !== m.o.desc || parse(m.src.split(' · ')[0], ctx).cat !== m.o.cat)) D.learn({ de: m.parsed.toLowerCase(), para: m.o.desc, categoria: m.o.cat, subcategoria: m.o.sub || '', sentido: m.o.io })
      setMsgs(ms => ms.map((x, j) => (j === i ? { ...x, state: 'added', id: row.id } : x)))
      toast('Registado.', async () => { await D.remove(row.id); if (row2) await D.remove(row2.id); setMsgs(ms => ms.map((x, j) => (j === i ? { ...x, state: 'cancelled' } : x))) })
    } catch (e) { toast('Não foi possível guardar: ' + e.message) }
  }
  function mic () {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition
    if (!SR) { toast('Usa o microfone do teclado do iPhone para ditar.'); return }
    if (rec) { rec.stop(); return }
    const r = new SR(); r.lang = 'pt-PT'; r.interimResults = true; r.continuous = false
    r.onresult = e => setText(Array.from(e.results).map(x => x[0].transcript).join(' '))
    r.onend = () => setRec(null); r.onerror = () => setRec(null)
    r.start(); setRec(r)
  }
  const visible = msgs.filter(m => m.state !== 'replaced')
  return (
    <div className="chat-page">
      <header className="top"><div className="top-r1"><Link className="ibtn as-back" to="/" aria-label="Voltar ao Início"><Icon n="left" /></Link><h1 className="ptitle as-t"><Me size={34} />Assistente</h1>{msgs.length > 0 && <button className="linkbtn" type="button" onClick={() => setMsgs([])}>Nova conversa</button>}</div></header>
      <div className="chat">
        {!visible.length && (
          <div className="hello">
            <div className="hi-top"><Me size={76} className="bob" /><p className="hi-big">Olá{D.prefs.nome ? ', ' + D.prefs.nome : ''}! Como te posso ajudar hoje?</p></div>
            <div className="hi-grid">{[['spark', 'Planeia o meu dia', 'Blocos com as tarefas e o calendário'], ['target', 'Em que me devo focar?', 'O mais urgente primeiro'], ['mic', 'Registar um gasto', 'Ex.: Uber 7,40 noite'], ['chart', 'Resumo da semana', 'Gastos, tarefas e sono']].map(([e, t, d]) => <button key={t} type="button" className="qa" onClick={() => (t === 'Registar um gasto' ? document.querySelector('.composer input')?.focus() : send(t))}><span className="qa-e"><Icon n={e} s={22} /></span><b>{t}</b><small>{d}</small></button>)}</div>
            {freq.length > 0 && <><h2 className="fr-h">Registar outra vez</h2><div className="fr-g">{freq.map(x => <button key={x.k} type="button" onClick={() => repetir(x)}><CatTile id={x.cat} size={36} /><span><b>{x.desc}</b><small className="num">{eur(x.v)}</small></span></button>)}</div></>}
            <h2 className="fr-h">Também podes escrever</h2>
            <p>Escreve ou dita o que gastaste ou recebeste. Mostro-te um cartão para confirmares antes de guardar. Também crio tarefas (“lembra-me de…”) e respondo a perguntas sobre as tuas contas.</p>
            <p className="note">“Entrada” ou “recebi” = dinheiro que entra. Para corrigir, diz por exemplo “afinal foram 10”, “é entrada”, “foi ontem” ou “põe em TVDE noite”.</p>
            <div className="chips">{SUGS.map(s => <button key={s} type="button" className="chip" onClick={() => send(s)}>{s}</button>)}</div>
          </div>
        )}
        {visible.map((m, k) => {
          const i = msgs.indexOf(m)
          if (m.who === 'me') return <div key={k} className="bub me">{m.text}</div>
          if (m.who === 'bot') return <div key={k} className="botrow"><Me size={30} /><div className="bub bot">{m.text}</div></div>
          if (m.who === 'plan') return <div key={k} className="botrow wide"><Me size={30} /><PlanCard m={m} onApply={() => applyPlan(i)} /></div>
          if (m.who === 'task') return <TaskCard key={k} t={D.tarefas.find(x => x.id === m.id)} onOpen={() => setEditT(m.id)} />
          if (m.state === 'added' && m.id) return <AddedCard key={k} m={m} r={D.all.find(r => r.id === m.id)} onOpen={() => setEditId(m.id)} />
          return <Card key={k} m={m} pessoas={D.pessoas} onChange={o => setMsgs(ms => ms.map((x, j) => (j === i ? { ...x, o } : x)))} onAdd={() => add(i)} onCancel={() => setMsgs(ms => ms.map((x, j) => (j === i ? { ...x, state: 'cancelled' } : x)))} />
        })}
        <div ref={end} className="chat-end" />
      </div>
      <div className="qchips">{!visible.length ? null : <>{freq.slice(0, 3).map(x => <button key={x.k} type="button" className="chip" onClick={() => repetir(x)}><Icon n="repeat" s={15} />{x.desc}</button>)}{QUICK.map(([ic, q]) => <button key={q} type="button" className="chip" onClick={() => send(q)}><Icon n={ic} s={15} />{q}</button>)}</>}</div>
      <form className="composer" onSubmit={e => { e.preventDefault(); send() }}>
        <input value={text} enterKeyHint="send" placeholder="Uber 7,40 noite" aria-label="Mensagem" onChange={e => setText(e.target.value)} />
        <button type="button" className={'ibtn' + (rec ? ' rec' : '')} aria-label={rec ? 'Parar' : 'Ditar'} onClick={mic}><Icon n="mic" /></button>
        <button type="submit" className="ibtn primary" aria-label="Enviar" disabled={!text.trim()}><Icon n="send" /></button>
      </form>
      {editT && D.tarefas.some(x => x.id === editT) && <TaskSheet x={D.tarefas.find(x => x.id === editT)} onClose={() => setEditT(null)} />}
      {editRow && <EditSheet key={editId} r={editRow} onClose={() => setEditId(null)} />}
    </div>
  )
}
