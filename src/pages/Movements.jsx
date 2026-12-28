import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useData } from '../lib/store.jsx'
import { cat, catName } from '../lib/categories.js'
import { eurS, fmtD, norm } from '../lib/format.js'
import { escondido, juntarPares, parDe } from '../lib/model.js'
import { medida, valorDia } from '../lib/dias.js'
import { Icon, Money } from '../components/ui.jsx'
import { TxList } from '../components/Tx.jsx'
import DayBars from '../components/DayBars.jsx'
import CatPick from '../components/CatPick.jsx'
import TopBar from '../components/TopBar.jsx'

const FILTROS = [['', 'Tudo'], ['gasto', 'Gastos'], ['in', 'Entradas'], ['out', 'Saídas'], ['apostas', 'Apostas'], ['amigos', 'Amigos'], ['receitas', 'Receitas'], ['interno', 'Entre contas'], ['rever', 'Por classificar']]
const TITULO = { gastos: 'Gastaste', entradas: 'Entrou', saídas: 'Saiu' }
export default function Movements () {
  const D = useData()
  const [sp, setSp] = useSearchParams()
  const f = sp.get('f') || ''
  const c = sp.get('c') || ''
  // o dia escolhido só vale no mês dele: ao mudar de mês deixa de filtrar
  const dia = (sp.get('d') || '').startsWith(D.month) ? sp.get('d') : ''
  const [q, setQ] = useState('')
  const por = (k, v) => { const n = new URLSearchParams(sp); if (v) n.set(k, v); else n.delete(k); setSp(n, { replace: true }) }
  const R = useMemo(() => {
    let R = D.doMes.filter(r => !escondido(r, { filtro: f, categoria: c, conta: D.conta }))
    if (f === 'in') R = R.filter(r => r.valor_c > 0); else if (f === 'out') R = R.filter(r => r.valor_c < 0)
    else if (f === 'rever') R = R.filter(r => r.categoria === 'Outros / Por Rever' || r.categoria === 'Transferências & Grupo')
    else if (f) R = R.filter(r => r.fluxo2 === f)
    if (c) R = R.filter(r => r.categoria === c)
    if (q) { const n = norm(q); R = R.filter(r => norm([r.descricao, r.pessoa, r.categoria, r.subcategoria, r.conta, r.nota].join(' ')).includes(n)) }
    return D.conta ? R : juntarPares(R, D.all)
  }, [D.doMes, D.all, D.conta, f, c, q])
  // os outros movimentos entre contas ficam fora de "Tudo"; diz quantos há e deixa abri-los
  const escondidos = (f === 'interno' || c || dia) ? 0 : (E => (D.conta ? E : juntarPares(E, D.all).filter(x => !R.some(r => r.neutro && r.id === parDe(x, D.all)?.id))).length)(D.doMes.filter(r => escondido(r, { filtro: f, conta: D.conta })))
  // em Todas, levantar dinheiro não é ganhar nem gastar: aparece na lista mas não entra no total
  const V = dia ? R.filter(r => r.data === dia) : R
  const tot = V.filter(r => r.estado !== 'no extrato' && !r.neutro && (r.fluxo2 !== 'interno' || f || c || D.conta)).reduce((s, r) => s + r.valor_c, 0)
  const fluxo = cat(c).fluxo
  const fb = f || (fluxo === 'receitas' ? 'in' : fluxo ? 'out' : '') // com uma categoria que não é gasto, as barras mostram as saídas (ou entradas) dela
  const big = V.reduce((s, r) => s + valorDia(r, fb), 0)
  const cats = useMemo(() => [...new Set(D.doMes.map(r => r.categoria))], [D.doMes])
  const filtrado = f || c || dia || q
  return (
    <>
      <TopBar />
      <div className="cols mov">
        <div className="col side">
          <section className="card mhead">
            <div className="mh-t"><div><p className="lbl">{TITULO[medida(fb)]}{dia ? ' a ' + fmtD(dia) : ''}{c ? ' em ' + catName(c) : ''}</p><Money c={big} big /></div>
              <p className="mh-n"><b className="num">{V.length}</b> {V.length === 1 ? 'movimento' : 'movimentos'}<br /><span className="num">saldo {eurS(tot)}</span></p></div>
            <DayBars rows={R} month={D.month} f={fb} sel={dia} onPick={d => por('d', d)} />
          </section>
          <label className="search"><Icon n="search" s={18} /><input type="search" value={q} placeholder="Procurar (Uber, Ana, café…)" onChange={e => setQ(e.target.value)} /></label>
          <div className="chips scroll">{FILTROS.map(([v, l]) => <button key={v} type="button" className="chip" aria-pressed={f === v} onClick={() => por('f', v)}>{l}</button>)}</div>
          <CatPick value={c} onChange={v => por('c', v)} so={cats} vazio />
        </div>
        <div className="col">
          {f === 'rever' && <p className="note">Movimentos sem categoria. Toca num deles e diz para que foi; com amigos, podes pôr ex.: Mobilidade › TVDE noite.</p>}
          {filtrado && <p className="filt"><span>{[dia && fmtD(dia), f && FILTROS.find(x => x[0] === f)?.[1], c && catName(c), q && `«${q}»`].filter(Boolean).join(' · ')}</span><button type="button" className="linkbtn" onClick={() => { setQ(''); setSp({}, { replace: true }) }}>Limpar filtros</button></p>}
          <TxList key={f + c + dia + D.month + D.conta} rows={V} cartoes soma={fb === '' || fb === 'gasto' ? 'gastos' : 'saldo'} empty={filtrado ? 'Nada com estes filtros.' : 'Ainda sem movimentos neste mês.'} />
          {escondidos > 0 && <button type="button" className="more" onClick={() => por('f', 'interno')}>Ver {escondidos} {escondidos === 1 ? 'movimento' : 'movimentos'} entre contas</button>}
        </div>
      </div>
    </>
  )
}
