import { useState } from 'react'
import { Avatar, CatDot, Money } from './ui.jsx'
import { catName } from '../lib/categories.js'
import { byDateDesc, dayLabel, fmtD } from '../lib/format.js'
import EditSheet from './EditSheet.jsx'

const ESTADO = { 'no extrato': 'no extrato', 'sem par': 'não está no extrato', 'por confirmar': 'por confirmar', confirmado: '' }
export function TxRow ({ r, onOpen, showDate }) {
  const title = r.pessoa && /^(MB Way|Transfer)/i.test(r.descricao) ? (r.valor_c > 0 ? 'De ' : 'Para ') + r.pessoa : r.descricao
  // entre contas: diz de que lado está este movimento (o outro lado aparece na outra conta)
  const conta = r.neutro ? (title === r.neutro ? '' : r.neutro) : r.fluxo2 === 'interno' ? (r.valor_c < 0 ? 'saiu de ' : 'entrou em ') + r.conta : r.conta
  const meta = [showDate && fmtD(r.data), catName(r.categoria) + (r.subcategoria ? ' · ' + r.subcategoria : ''), r.pessoa && !title.includes(r.pessoa) ? r.pessoa : '', conta].filter(Boolean).join(' · ')
  const flag = r.origem !== 'extrato' && ESTADO[r.estado]
  return (
    <li>
      <button type="button" className={'tx' + (r.estado === 'no extrato' ? ' dim' : '')} onClick={() => onOpen(r)}>
        {r.pessoa ? <Avatar name={r.pessoa} size={38} /> : <span className="tile"><CatDot id={r.categoria} /></span>}
        <span className="tx-t"><span className="ds">{title}</span><span className="mt">{flag && <span className={'flag ' + r.estado.replace(' ', '-')}>{flag}</span>}{r.origem !== 'extrato' && !flag && <span className="flag reg">registo</span>}{meta}</span></span>
        <span className={'am' + (r.valor_c > 0 && !r.neutro ? ' pos' : '')}>{r.neutro ? <Money c={Math.abs(r.valor_c)} /> : <Money c={r.valor_c} signed />}</span>
      </button>
    </li>
  )
}
export function TxList ({ rows, grouped = true, limit = 60, empty = 'Sem movimentos.' }) {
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
      {!rows.length && <p className="empty">{empty}</p>}
      {grouped
        ? out.map(([d, rs]) => <div key={d}><div className="day">{dayLabel(d)}</div><ul className="txl">{rs.map(r => <TxRow key={r.id} r={r} onOpen={setOpen} />)}</ul></div>)
        : <ul className="txl">{R.map(r => <TxRow key={r.id} r={r} onOpen={setOpen} showDate />)}</ul>}
      {rows.length > n && <button className="more" type="button" onClick={() => setN(n + 100)}>Ver mais ({rows.length - n})</button>}
      {open && <EditSheet r={open} onClose={() => setOpen(null)} />}
    </>
  )
}
