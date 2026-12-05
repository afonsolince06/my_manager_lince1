import { Link, useParams } from 'react-router-dom'
import { useData } from '../lib/store.jsx'
import { people, porConta } from '../lib/model.js'
import { catName, cat } from '../lib/categories.js'
import { eur, eurS } from '../lib/format.js'
import { Avatar, Icon, Money } from '../components/ui.jsx'
import { TxList } from '../components/Tx.jsx'
import TopBar from '../components/TopBar.jsx'

function byCat (R) {
  const m = {}
  for (const r of R) { const k = r.categoria + (r.subcategoria ? ' › ' + r.subcategoria : ''); (m[k] ||= { k, id: r.categoria, sub: r.subcategoria, v: 0, n: 0 }); m[k].v += r.valor_c; m[k].n++ }
  return Object.values(m).sort((a, b) => Math.abs(b.v) - Math.abs(a.v))
}
export function Friends () {
  const D = useData()
  const R = D.doMes.filter(r => r.estado !== 'no extrato')
  const ps = people(R)
  const withP = R.filter(r => r.pessoa)
  const semCat = withP.filter(r => r.categoria === 'Transferências & Grupo').length
  const cats = byCat(withP)
  const pc = porConta(D.all.filter(r => r.estado !== 'no extrato'))
  return (
    <>
      <TopBar />
      <section className="card">
        <div className="ch"><h2>Dinheiro com amigos</h2><span className="hint">{ps.length} pessoas</span></div>
        <div className="trio">
          <div><span>Enviaste</span><b className="num">{eur(ps.reduce((s, p) => s + p.env, 0))}</b></div>
          <div><span>Recebeste</span><b className="num pos">{eur(ps.reduce((s, p) => s + p.rec, 0))}</b></div>
          <div><span>Por classificar</span><b className="num">{semCat}</b></div>
        </div>
        {semCat > 0 && <p className="note">Toca num movimento e diz para que foi (ex.: Mobilidade › Uber noite, Refeições). Assim entra nos teus gastos certos.</p>}
      </section>
      {cats.length > 0 && <section className="card"><div className="ch"><h2>Para que foi</h2></div>
        <ul className="kv">{cats.map(c => <li key={c.k}><span><span className="dot" style={{ background: cat(c.id).cor }} /> {c.id === 'Transferências & Grupo' ? 'Sem categoria' : catName(c.id)}{c.sub ? ' › ' + c.sub : ''} <small>· {c.n}</small></span><b className={'num ' + (c.v > 0 ? 'pos' : '')}>{eurS(c.v)}</b></li>)}</ul></section>}
      {pc.length > 0 && <section className="card"><div className="ch"><h2>Apostas por conta de amigos</h2><span className="hint">desde sempre</span></div>
        <ul className="plist">{pc.map(p => { const d = p.mandou - p.pagaste; return <li key={p.nome}><Link to={'/amigos/' + encodeURIComponent(p.nome)}><Avatar name={p.nome} /><span className="p-t"><span>{p.nome}</span><small>{['mandou-te ' + eur(p.mandou), p.pagaste && 'pagaste-lhe ' + eur(p.pagaste)].filter(Boolean).join(' · ')}</small></span><b className={'num ' + (d > 0 ? 'pos' : '')}>{eurS(d)}</b><Icon n="chev" s={16} /></Link></li> })}</ul>
        <p className="note">Dinheiro que te mandaram para apostares por eles. Já conta nas tuas Apostas, porque passou pela tua Betclic ou Betano. Positivo quer dizer que recebeste mais do que lhe pagaste.</p>
      </section>}
      <section className="card">
        <ul className="plist">{ps.map(p => { const net = p.rec - p.env; return <li key={p.nome}><Link to={'/amigos/' + encodeURIComponent(p.nome)}><Avatar name={p.nome} /><span className="p-t"><span>{p.nome}</span><small>{[p.env && 'enviaste ' + eur(p.env), p.rec && 'recebeste ' + eur(p.rec)].filter(Boolean).join(' · ')}</small></span><b className={'num ' + (net > 0 ? 'pos' : '')}>{eurS(net)}</b><Icon n="chev" s={16} /></Link></li> })}</ul>
        {!ps.length && <p className="empty">Sem dinheiro com amigos neste mês.</p>}
      </section>
    </>
  )
}
export function Person () {
  const { nome } = useParams(); const D = useData()
  const all = D.all.filter(r => r.pessoa === nome && r.estado !== 'no extrato')
  const R = D.doMes.filter(r => r.pessoa === nome && r.estado !== 'no extrato')
  const net = R.reduce((s, r) => s + r.valor_c, 0), netAll = all.reduce((s, r) => s + r.valor_c, 0)
  return (
    <>
      <TopBar />
      <Link className="back" to="/amigos"><Icon n="left" s={18} />Amigos</Link>
      <section className="card">
        <div className="person"><Avatar name={nome} size={56} /><div><h2>{nome}</h2><p className="note">Este mês <b className={net > 0 ? 'pos' : ''}><Money c={net} signed /></b> · desde sempre <b className={netAll > 0 ? 'pos' : ''}><Money c={netAll} signed /></b></p></div></div>
        <ul className="kv">{byCat(R).map(c => <li key={c.k}><span>{catName(c.id)}{c.sub ? ' › ' + c.sub : ''}</span><b className={'num ' + (c.v > 0 ? 'pos' : '')}>{eurS(c.v)}</b></li>)}</ul>
      </section>
      <section className="card"><TxList rows={R} empty="Sem movimentos com esta pessoa neste mês." /></section>
    </>
  )
}
