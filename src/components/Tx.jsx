import { useState } from 'react'
import { Avatar, CatTile, Icon, Money } from './ui.jsx'
import { cat, catName } from '../lib/categories.js'
import { byDateDesc, dayLabel, eur, eurS, fmtD } from '../lib/format.js'
import { valorDia } from '../lib/dias.js'
import EditSheet from './EditSheet.jsx'

const ESTADO = { 'no extrato': 'no extrato', 'sem par': 'não está no extrato', 'por confirmar': 'por confirmar', confirmado: '' }
const DS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado']
export function TxRow ({ r, onOpen, showDate }) {
  const title = r.pessoa && /^(MB Way|Transfer)/i.test(r.descricao) ? (r.valor_c > 0 ? 'De ' : 'Para ') + r.pessoa : r.descricao
  // entre contas: diz de que lado está este movimento (o outro lado aparece na outra conta)
  const conta = r.neutro ? (title === r.neutro ? '' : r.neutro) : r.fluxo2 === 'interno' ? (r.valor_c < 0 ? 'saiu de ' : 'entrou em ') + r.conta : r.conta
  const meta = [showDate && fmtD(r.data), r.subcategoria || catName(r.categoria), r.pessoa && !title.includes(r.pessoa) ? r.pessoa : '', conta].filter(Boolean).join(' · ')
  const flag = r.origem !== 'extrato' && ESTADO[r.estado]
  return (
    <li>
      <button type="button" className={'tx' + (r.estado === 'no extrato' ? ' dim' : '')} onClick={() => onOpen(r)}>
        {r.pessoa ? <span className="av-w"><Avatar name={r.pessoa} size={40} />{r.fluxo2 !== 'amigos' && <span className="av-c" style={{ '--c': cat(r.categoria).cor }} title={catName(r.categoria)}><Icon n={cat(r.categoria).ic || 'help'} s={11} /></span>}</span> : <CatTile id={r.categoria} />}
        <span className="tx-t"><span className="ds">{title}</span><span className="mt">{flag && <span className={'flag ' + r.estado.replace(' ', '-')}>{flag}</span>}{meta}</span></span>
        <span className={'am' + (r.valor_c > 0 && !r.neutro ? ' pos' : '')}>{r.neutro ? <Money c={Math.abs(r.valor_c)} /> : <Money c={r.valor_c} signed />}</span>
      </button>
    </li>
  )
}
// total do dia: o que gastaste nesse dia (ou, com outro filtro ligado, a soma do que está à vista)
function totalDia (rs, soma) {
  if (soma === 'gastos') { const v = rs.reduce((s, r) => s + valorDia(r), 0); return v > 0 ? 'gastaste ' + eur(v) : '' }
  const v = rs.reduce((s, r) => (r.estado === 'no extrato' || r.neutro ? s : s + r.valor_c), 0)
  return v ? eurS(v) : ''
}
/** cartoes: cada dia no seu cartão, com o total (página Movimentos) */
export function TxList ({ rows, grouped = true, limit = 60, empty = 'Sem movimentos.', cartoes, soma = 'gastos' }) {
  const [open, setOpen] = useState(null)
  const [n, setN] = useState(limit)
  const R = (grouped ? [...rows].sort(byDateDesc) : rows).slice(0, n) // um só grupo por dia, do mais recente para o mais antigo
  const out = []
  if (grouped) {
    let day = null, cur = null
    for (const r of R) { if (r.data !== day) { day = r.data; cur = []; out.push([day, cur]) } cur.push(r) }
  }
  return (
    <>
      {!rows.length && <p className={'empty' + (cartoes ? ' big' : '')}>{empty}</p>}
      {grouped
        // o total sai da lista toda, para não mudar se o dia ficar cortado pelo "Ver mais"
        ? out.map(([d, rs]) => <div key={d} className={cartoes ? 'card dcard' : undefined}><div className="day"><span><b>{dayLabel(d)}</b> {DS[new Date(d + 'T12:00').getDay()]}</span>{cartoes && <span className="num">{totalDia(rows.filter(r => r.data === d), soma)}</span>}</div><ul className="txl">{rs.map(r => <TxRow key={r.id} r={r} onOpen={setOpen} />)}</ul></div>)
        : <ul className="txl">{R.map(r => <TxRow key={r.id} r={r} onOpen={setOpen} showDate />)}</ul>}
      {rows.length > n && <button className="more" type="button" onClick={() => setN(n + 100)}>Ver mais ({rows.length - n})</button>}
      {open && <EditSheet r={open} onClose={() => setOpen(null)} />}
    </>
  )
}
