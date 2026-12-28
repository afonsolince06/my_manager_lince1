import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useData } from '../lib/store.jsx'
import { people, porConta } from '../lib/model.js'
import { catName } from '../lib/categories.js'
import { eur, eurS } from '../lib/format.js'
import { Avatar, CatTile, Icon, Money, Seg } from '../components/ui.jsx'
import { TxList } from '../components/Tx.jsx'
import TopBar from '../components/TopBar.jsx'

function byCat (R) {
  const m = {}
  for (const r of R) { const k = r.categoria + (r.subcategoria ? ' › ' + r.subcategoria : ''); (m[k] ||= { k, id: r.categoria, sub: r.subcategoria, v: 0, n: 0 }); m[k].v += r.valor_c; m[k].n++ }
  return Object.values(m).sort((a, b) => Math.abs(b.v) - Math.abs(a.v))
}
const nomeCat = c => (c.id === 'Transferências & Grupo' ? 'Sem categoria' : c.sub || catName(c.id))
// quanto enviaste contra quanto recebeste, na mesma barra
const Racio = ({ env, rec, max }) => <span className="racio" style={max ? { width: Math.max(6, (env + rec) / max * 100) + '%' } : undefined} aria-hidden="true">{env > 0 && <i style={{ flexGrow: env }} />}{rec > 0 && <i className="r" style={{ flexGrow: rec }} />}</span>
function Pessoa ({ p, max }) {
  const net = p.rec - p.env
  return (
    <li><Link to={'/amigos/' + encodeURIComponent(p.nome)}><Avatar name={p.nome} size={44} />
      <span className="p-t"><span className="p-n"><span>{p.nome}</span><b className={'num ' + (net > 0 ? 'pos' : '')}>{eurS(net)}</b></span><Racio env={p.env} rec={p.rec} max={max} />
        <small>{[p.env && 'enviaste ' + eur(p.env), p.rec && 'recebeste ' + eur(p.rec)].filter(Boolean).join(' · ')}</small></span></Link></li>
  )
}
const ParaQue = ({ cats }) => <ul className="kv">{cats.map(c => <li key={c.k}><span><CatTile id={c.id} size={34} /><span className="kv-t"><span>{nomeCat(c)}</span><small>{c.n} {c.n === 1 ? 'movimento' : 'movimentos'}</small></span></span><b className={'num ' + (c.v > 0 ? 'pos' : '')}>{eurS(c.v)}</b></li>)}</ul>
const frase = (env, rec) => (env && rec ? `Enviaste ${eur(env)} · recebeste ${eur(rec)}` : env ? 'Só enviaste, não recebeste nada' : rec ? 'Só recebeste, não enviaste nada' : 'Sem movimentos aqui.')
const titulo = net => (net > 0 ? 'Recebeste a mais' : net < 0 ? 'Enviaste a mais' : 'Estão quites')

export function Friends () {
  const D = useData()
  const R = D.doMes.filter(r => r.estado !== 'no extrato')
  const ps = people(R)
  const withP = R.filter(r => r.pessoa)
  const semCat = withP.filter(r => r.categoria === 'Transferências & Grupo').length
  const cats = byCat(withP)
  const pc = porConta(D.all.filter(r => r.estado !== 'no extrato'))
  const env = ps.reduce((s, p) => s + p.env, 0), rec = ps.reduce((s, p) => s + p.rec, 0)
  const max = Math.max(1, ...ps.map(p => p.env + p.rec))
  return (
    <>
      <TopBar />
      <div className="cols">
      <div className="col">
      <section className="card hero rosa">
        <div className="he-t"><p className="lbl">{titulo(rec - env)}</p>{ps.length > 0 && <span className="he-c">{ps.length} {ps.length === 1 ? 'pessoa' : 'pessoas'}</span>}</div>
        <div className="hero-n"><Money c={Math.abs(rec - env)} big /></div>
        <p className="he-s">{frase(env, rec)}</p>
        {env > 0 && rec > 0 && <><Racio env={env} rec={rec} /><p className="rc-l"><span><i />enviaste</span><span><i className="r" />recebeste</span></p></>}
      </section>
      {semCat > 0 && <Link className="renov" to="/movimentos?f=rever"><Icon n="help" s={18} /><span>{semCat} {semCat === 1 ? 'movimento' : 'movimentos'} por classificar. Diz para que foi e conta no gasto certo.</span><Icon n="chev" s={16} /></Link>}
      <section className="card">
        <div className="ch"><h2>Pessoas</h2></div>
        <ul className="plist">{ps.map(p => <Pessoa key={p.nome} p={p} max={max} />)}</ul>
        {!ps.length && <p className="empty">Sem dinheiro com amigos neste mês.</p>}
      </section>
      </div>
      <div className="col">
      {cats.length > 0 && <section className="card"><div className="ch"><h2>Para que foi</h2></div><ParaQue cats={cats} /></section>}
      {pc.length > 0 && <section className="card"><div className="ch"><h2>Apostas por conta de amigos</h2><span className="hint">desde sempre</span></div>
        <ul className="plist">{pc.map(p => { const d = p.mandou - p.pagaste; return <li key={p.nome}><Link to={'/amigos/' + encodeURIComponent(p.nome)}><Avatar name={p.nome} /><span className="p-t"><span>{p.nome}</span><small>{['mandou-te ' + eur(p.mandou), p.pagaste && 'pagaste-lhe ' + eur(p.pagaste)].filter(Boolean).join(' · ')}</small></span><b className={'num ' + (d > 0 ? 'pos' : '')}>{eurS(d)}</b><Icon n="chev" s={16} /></Link></li> })}</ul>
        <p className="note">Dinheiro que te mandaram para apostares por eles. Já conta nas tuas Apostas, porque passou pela tua Betclic ou Betano. Positivo quer dizer que recebeste mais do que lhe pagaste.</p>
      </section>}
      </div>
      </div>
    </>
  )
}
export function Person () {
  const { nome } = useParams(); const D = useData()
  const all = D.all.filter(r => r.pessoa === nome && r.estado !== 'no extrato')
  const mes = D.doMes.filter(r => r.pessoa === nome && r.estado !== 'no extrato')
  // sem nada este mês, abre logo o histórico
  const [sempre, setSempre] = useState(!mes.length)
  const R = sempre ? all : mes
  const p = people(R)[0] || { env: 0, rec: 0 }; const net = p.rec - p.env
  return (
    <>
      <TopBar back="/amigos" />
      <div className="cols">
      <div className="col">
      <section className="card hero rosa">
        <div className="he-t"><p className="lbl"><Avatar name={nome} size={38} />{nome}</p></div>
        <p className="he-s">{titulo(net)}</p>
        <div className="hero-n"><Money c={Math.abs(net)} big /></div>
        <p className="he-s">{frase(p.env, p.rec)}</p>
        {p.env > 0 && p.rec > 0 && <><Racio env={p.env} rec={p.rec} /><p className="rc-l"><span><i />enviaste</span><span><i className="r" />recebeste</span></p></>}
        <Seg small value={sempre} onChange={setSempre} options={[[false, 'Este mês'], [true, 'Desde sempre']]} />
      </section>
      {R.length > 0 && <section className="card"><div className="ch"><h2>Para que foi</h2></div><ParaQue cats={byCat(R)} /></section>}
      </div>
      <div className="col"><TxList key={String(sempre)} rows={R} cartoes soma="saldo" empty={sempre ? 'Sem movimentos com esta pessoa.' : 'Sem movimentos com esta pessoa neste mês.'} /></div>
      </div>
    </>
  )
}
