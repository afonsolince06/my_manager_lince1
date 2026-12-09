import { useEffect, useMemo, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { useData, FLUXO, toRow } from '../lib/store.jsx'
import { CATS, cat, catName, fluxoOf } from '../lib/categories.js'
import { eur, cents, fmtD, today } from '../lib/format.js'

// "Ilha": o que chegou do atalho do iPhone aparece numa pílula. Toca para abrir, escolhe a categoria e adiciona ou ignora.
const addDays = (d, n) => { const x = new Date(d + 'T12:00'); x.setDate(x.getDate() + n); return x.toISOString().slice(0, 10) }
const ord = n => n + '.º'

export default function Island () {
  const D = useData(); const loc = useLocation()
  const [open, setOpen] = useState(false)
  const [done, setDone] = useState(null) // {txt, undo}
  const [fix, setFix] = useState({}) // categoria/sub/valor escolhidos antes de adicionar
  const [busy, setBusy] = useState(false)
  const queue = useMemo(() => [
    ...D.all.filter(r => r.estado === 'por confirmar').sort((a, b) => a.data.localeCompare(b.data)).map(r => ({ k: 'r' + r.id, tipo: 'row', r })),
    ...D.inboxWait.map(w => ({ k: 'w' + w.id, tipo: 'wait', w }))
  ], [D.all, D.inboxWait])
  const it = queue[0]
  useEffect(() => { setFix({}) }, [it?.k])
  useEffect(() => { if (!done) return; const h = setTimeout(() => setDone(null), 4000); return () => clearTimeout(h) }, [done])
  useEffect(() => { if (!queue.length) setOpen(false) }, [queue.length])
  if (loc.pathname.startsWith('/assistente') || loc.pathname.startsWith('/mais')) return null

  if (done) return (
    <div className="island done" role="status">
      <span className="is-ic ok">✓</span><span className="is-t"><b>{done.txt}</b><small>{done.sub}</small><span className="is-bar" /></span>
      {done.undo && <button type="button" className="is-undo" onClick={async () => { const u = done.undo; setDone(null); await u() }}>Desfazer</button>}
    </div>
  )
  if (!it) return null

  // dados do item
  const isRow = it.tipo === 'row'
  const base = isRow ? { desc: it.r.descricao, val: it.r.valor_c, cat: it.r.categoria, sub: it.r.subcategoria || '', d: it.r.data, conta: it.r.conta, texto: it.r.texto_original, pessoa: it.r.pessoa }
    : { desc: it.w.o.desc, val: 0, cat: it.w.o.cat, sub: it.w.o.sub || '', d: it.w.o.d, conta: it.w.o.acc || '', texto: it.w.texto, pessoa: it.w.o.who }
  const c = fix.cat ?? base.cat, sub = fix.sub ?? base.sub
  const valC = isRow ? base.val : (cents(fix.val) ? (it.w.o.io === 'in' ? 1 : -1) * cents(fix.val) : 0)
  const kind = !isRow ? 'check' : base.val > 0 ? 'credit' : 'debit'
  const semana = D.all.filter(r => r.data > addDays(base.d, -7) && r.data <= base.d && r.categoria === c && (!sub || r.subcategoria === sub) && r.estado !== 'por confirmar').length
  const hint = c && c !== 'Outros / Por Rever' && c !== 'Transferências & Grupo' ? `Parece ${(sub || catName(c)).toLowerCase()}${semana ? ` · ${ord(semana + 1)} esta semana` : ''}` : 'Não percebi a categoria. Escolhe uma.'

  async function add () {
    setBusy(true)
    try {
      if (isRow) {
        const prev = { confirmado: false, categoria: it.r.categoria, subcategoria: it.r.subcategoria, fluxo: it.r.fluxo }
        await D.update(it.r.id, { confirmado: true, categoria: c, subcategoria: sub, fluxo: FLUXO[fluxoOf(c)] })
        setDone({ txt: 'Adicionado', sub: `${eur(Math.abs(valC))} · ${catName(c)}`, undo: () => D.update(it.r.id, prev) })
      } else {
        if (!valC) { setBusy(false); return }
        const row = await D.add({ ...toRow({ ...it.w.o, val: fix.val, cat: c, sub }, 'atalho', it.w.texto), confirmado: true })
        await D.markInbox(it.w.id)
        setDone({ txt: 'Adicionado', sub: `${eur(Math.abs(valC))} · ${catName(c)}`, undo: () => D.remove(row.id) })
      }
    } catch (e) { setDone({ txt: 'Não guardei', sub: e.message }) }
    setBusy(false)
  }
  async function ignore () {
    setBusy(true)
    try {
      if (isRow) {
        const { id, estado, par, fluxo2, ...keep } = it.r
        await D.remove(id)
        setDone({ txt: 'Ignorado', sub: base.desc, undo: () => D.add(keep) })
      } else { await D.markInbox(it.w.id); setDone({ txt: 'Ignorado', sub: base.desc }) }
    } catch (e) { setDone({ txt: 'Não consegui', sub: e.message }) }
    setBusy(false)
  }

  const icon = { debit: '↓', credit: '↑', check: '!' }[kind]
  if (!open) return (
    <button type="button" className={'island ' + kind} onClick={() => setOpen(true)} aria-label="Abrir movimento detetado">
      <span className={'is-ic ' + kind}>{icon}</span>
      <span className="is-t"><b>{kind === 'check' ? 'Confirmar valor' : base.desc}</b>{queue.length > 1 && <small>{queue.length} a rever</small>}</span>
      {kind !== 'check' && <b className="is-v num">{valC > 0 ? '+' : '−'}{eur(Math.abs(valC))}</b>}
    </button>
  )
  return (
    <div className="island-wrap" onClick={e => { if (e.target === e.currentTarget) setOpen(false) }}>
      <div className="island isl-open" role="dialog" aria-label="Movimento detetado">
        <div className="is-head"><span className={'is-ic ' + kind}>{icon}</span><span>Atalho do iPhone{queue.length > 1 ? ` · 1 de ${queue.length}` : ''}</span><span className={'is-tag ' + kind}>{kind === 'debit' ? 'Saída' : kind === 'credit' ? 'Entrada' : 'Sem valor'}</span><button type="button" className="is-x" aria-label="Fechar" onClick={() => setOpen(false)}>✕</button></div>
        <p className="is-desc">{base.desc}{base.pessoa ? ' · ' + base.pessoa : ''}</p>
        {kind === 'check'
          ? <input className="is-amount mono" inputMode="decimal" autoFocus placeholder="0,00 €" value={fix.val || ''} onChange={e => setFix(f => ({ ...f, val: e.target.value }))} aria-label="Valor" />
          : <p className="is-amount mono">{valC > 0 ? '+' : '−'}{eur(Math.abs(valC))}</p>}
        <div className="is-chips">
          <label className="is-chip"><span className="dot" style={{ background: cat(c).cor }} /><select value={c} onChange={e => setFix(f => ({ ...f, cat: e.target.value, sub: '' }))} aria-label="Categoria">{CATS.map(x => <option key={x.id} value={x.id}>{x.nome}</option>)}</select></label>
          {cat(c).subs.length > 0 && <label className="is-chip"><select value={sub} onChange={e => setFix(f => ({ ...f, sub: e.target.value }))} aria-label="Subcategoria"><option value="">sem subcategoria</option>{cat(c).subs.map(s => <option key={s}>{s}</option>)}</select></label>}
          <span className="is-chip muted">{base.d === today() ? 'Hoje' : fmtD(base.d)} · {base.conta || 'conta?'}</span>
        </div>
        {base.texto && <div className="is-msg"><small>Mensagem do atalho</small><span className="mono">{base.texto}</span></div>}
        <p className="is-hint">✦ {hint}</p>
        <div className="is-btns">
          <button type="button" className="btn" disabled={busy} onClick={ignore}>Ignorar</button>
          <button type="button" className="btn accent" disabled={busy || !valC} onClick={add}>✓ Adicionar</button>
        </div>
      </div>
    </div>
  )
}
