import { useParams } from 'react-router-dom'
import { useData } from '../lib/store.jsx'
import { bySub, efeito } from '../lib/model.js'
import { cat } from '../lib/categories.js'
import { eur, fmtD } from '../lib/format.js'
import { CatTile, Money } from '../components/ui.jsx'
import { TxList } from '../components/Tx.jsx'
import DayBars from '../components/DayBars.jsx'
import TopBar from '../components/TopBar.jsx'
import { useState } from 'react'

export default function Category () {
  const { id } = useParams(); const D = useData(); const c = cat(id)
  const [sub, setSub] = useState('')
  const [diaS, setDia] = useState(''); const dia = diaS.startsWith(D.month) ? diaS : ''
  const R = D.doMes.filter(r => r.categoria === id && r.estado !== 'no extrato')
  const tot = -R.reduce((s, r) => s + efeito(r), 0)
  const subs = bySub(R); const max = Math.max(1, ...subs.map(s => Math.abs(s.v)))
  const shown = R.filter(r => (!sub || (r.subcategoria || 'Sem subcategoria') === sub) && (!dia || r.data === dia))
  const amigos = R.filter(r => r.pessoa)
  const pagaste = -R.filter(r => efeito(r) < 0).reduce((s, r) => s + efeito(r), 0)
  const devolveram = R.filter(r => efeito(r) > 0).reduce((s, r) => s + efeito(r), 0)
  return (
    <>
      <TopBar back="/dinheiro" />
      <section className="card">
        <div className="cat-h"><CatTile id={id} size={52} /><div><p className="lbl">{c.nome}</p><Money c={tot} big /></div></div>
        {!c.fluxo && <div style={{ color: c.cor }}><DayBars rows={R} month={D.month} sel={dia} onPick={setDia} height={72} /></div>}
        {devolveram > 0 && <ul className="kv"><li><span>Pagaste</span><b className="num">{eur(pagaste)}</b></li>{Object.entries(R.filter(r => efeito(r) > 0).reduce((m, r) => { const k = r.pessoa || 'Devoluções'; m[k] = (m[k] || 0) + efeito(r); return m }, {})).map(([k, v]) => <li key={k}><span>{k} devolveu</span><b className="num pos">+{eur(v)}</b></li>)}<li><span><b>A tua parte</b></span><b className="num">{eur(tot)}</b></li></ul>}
        {amigos.length > 0 && <p className="note">O dinheiro com amigos aparece aqui e também em Amigos.</p>}
        {subs.length > 1 && <ul className="bars sm">{subs.map(s => (
          <li key={s.k}><button type="button" aria-pressed={sub === s.k} onClick={() => setSub(sub === s.k ? '' : s.k)}>
            <span className="b-t"><span className="b-n">{s.k}</span><span className="b-v num">{eur(s.v)}</span></span>
            <span className="track"><i style={{ width: Math.max(2, Math.abs(s.v) / max * 100) + '%', background: c.cor }} /></span>
            <span className="b-s">{s.n} {s.n === 1 ? 'movimento' : 'movimentos'}</span>
          </button></li>))}</ul>}
      </section>
      <section className="card"><div className="ch"><h2>{[sub, dia && fmtD(dia)].filter(Boolean).join(' · ') || 'Movimentos'}</h2>{(sub || dia) && <button className="linkbtn" type="button" onClick={() => { setSub(''); setDia('') }}>ver todos</button>}</div><TxList rows={shown} /></section>
    </>
  )
}
