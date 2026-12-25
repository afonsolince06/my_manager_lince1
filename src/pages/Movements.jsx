import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useData } from '../lib/store.jsx'
import { CATS } from '../lib/categories.js'
import { eurS, norm } from '../lib/format.js'
import { escondido, juntarPares, parDe } from '../lib/model.js'
import { Icon } from '../components/ui.jsx'
import { TxList } from '../components/Tx.jsx'
import TopBar from '../components/TopBar.jsx'

const FILTROS = [['', 'Tudo'], ['out', 'Saídas'], ['in', 'Entradas'], ['gasto', 'Gastos'], ['apostas', 'Apostas'], ['amigos', 'Amigos'], ['receitas', 'Receitas'], ['interno', 'Entre contas'], ['rever', 'Por classificar']]
export default function Movements () {
  const D = useData()
  const [sp, setSp] = useSearchParams()
  const f = sp.get('f') || ''
  const [q, setQ] = useState('')
  const [c, setC] = useState('')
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
  const escondidos = (f === 'interno' || c) ? 0 : (E => (D.conta ? E : juntarPares(E, D.all).filter(x => !R.some(r => r.neutro && r.id === parDe(x, D.all)?.id))).length)(D.doMes.filter(r => escondido(r, { filtro: f, conta: D.conta })))
  // em Todas, levantar dinheiro não é ganhar nem gastar: aparece na lista mas não entra no total
  const tot = R.filter(r => r.estado !== 'no extrato' && !r.neutro && (r.fluxo2 !== 'interno' || f || c || D.conta)).reduce((s, r) => s + r.valor_c, 0)
  return (
    <>
      <TopBar />
      <section className="card">
        <div className="ch"><h2>Movimentos</h2><span className="hint num">{R.length} · {eurS(tot)}</span></div>
        <div className="search"><Icon n="search" s={18} /><input type="search" value={q} placeholder="Procurar (Uber, Ana, café…)" onChange={e => setQ(e.target.value)} /></div>
        <div className="chips scroll">{FILTROS.map(([v, l]) => <button key={v} type="button" className="chip" aria-pressed={f === v} onClick={() => { sp.set('f', v); if (!v) sp.delete('f'); setSp(sp, { replace: true }) }}>{l}</button>)}</div>
        <select className="sel" aria-label="Categoria" value={c} onChange={e => setC(e.target.value)}><option value="">Todas as categorias</option>{CATS.map(x => <option key={x.id} value={x.id}>{x.nome}</option>)}</select>
        {f === 'rever' && <p className="note">Movimentos sem categoria. Toca num deles e diz para que foi; com amigos, podes pôr ex.: Mobilidade › TVDE noite.</p>}
        <TxList rows={R} />
        {escondidos > 0 && <button type="button" className="more" onClick={() => { sp.set('f', 'interno'); setSp(sp, { replace: true }) }}>Ver {escondidos} {escondidos === 1 ? 'movimento' : 'movimentos'} entre contas</button>}
      </section>
    </>
  )
}
