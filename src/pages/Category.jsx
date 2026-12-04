import { useParams, Link } from 'react-router-dom'
import { useData } from '../lib/store.jsx'
import { bySub, efeito } from '../lib/model.js'
import { cat } from '../lib/categories.js'
import { eur } from '../lib/format.js'
import { Money, Icon } from '../components/ui.jsx'
import { TxList } from '../components/Tx.jsx'
import TopBar from '../components/TopBar.jsx'
import { useState } from 'react'

export default function Category () {
  const { id } = useParams(); const D = useData(); const c = cat(id)
  const [sub, setSub] = useState('')
  const R = D.doMes.filter(r => r.categoria === id && r.estado !== 'no extrato')
  const tot = -R.reduce((s, r) => s + efeito(r), 0)
  const subs = bySub(R); const max = Math.max(1, ...subs.map(s => Math.abs(s.v)))
  const shown = sub ? R.filter(r => (r.subcategoria || 'Sem subcategoria') === sub) : R
  const amigos = R.filter(r => r.pessoa)
  return (
    <>
      <TopBar />
      <Link className="back" to="/"><Icon n="left" s={18} />Início</Link>
      <section className="card">
        <p className="lbl"><span className="dot" style={{ background: c.cor }} /> {c.nome}</p>
        <div className="hero-n"><Money c={tot} big /></div>
        {amigos.length > 0 && <p className="note">Inclui {amigos.length} {amigos.length === 1 ? 'movimento' : 'movimentos'} com amigos (o que te devolveram desconta).</p>}
        {subs.length > 1 && <ul className="bars sm">{subs.map(s => (
          <li key={s.k}><button type="button" aria-pressed={sub === s.k} onClick={() => setSub(sub === s.k ? '' : s.k)}>
            <span className="b-t"><span className="b-n">{s.k}</span><span className="b-v num">{eur(s.v)}</span></span>
            <span className="track"><i style={{ width: Math.max(2, Math.abs(s.v) / max * 100) + '%', background: c.cor }} /></span>
            <span className="b-s">{s.n} {s.n === 1 ? 'movimento' : 'movimentos'}</span>
          </button></li>))}</ul>}
      </section>
      <section className="card"><div className="ch"><h2>{sub || 'Movimentos'}</h2>{sub && <button className="linkbtn" type="button" onClick={() => setSub('')}>ver todos</button>}</div><TxList rows={shown} /></section>
    </>
  )
}
