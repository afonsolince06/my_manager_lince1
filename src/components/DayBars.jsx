import { useMemo, useRef, useState } from 'react'
import { eur, fmtD, today } from '../lib/format.js'
import { porDiaDoMes, medida } from '../lib/dias.js'

const DIA = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado']
const nomeDia = d => `${DIA[new Date(d + 'T12:00').getDay()]}, ${fmtD(d)}`
const NOMES = { gastos: ['gasto', 'gastos'], entradas: ['entrada', 'entradas'], saídas: ['saída', 'saídas'] }

/** barras do mês, uma por dia. Arrasta o dedo para ver cada dia; ao largar, onPick(dia) escolhe-o (outra vez no mesmo dia, limpa) */
export default function DayBars ({ rows, month, f = '', sel = '', onPick, height = 96 }) {
  const B = useMemo(() => porDiaDoMes(rows, month, f), [rows, month, f])
  const [hov, setHov] = useState('')
  const box = useRef(null); const start = useRef('')
  const t = today()
  const max = Math.max(1, ...B.map(x => x.v))
  const top = B.reduce((a, b) => (b.v > a.v ? b : a), B[0])
  const cur = B.find(x => x.d === (hov || sel))
  const at = e => { const r = box.current.getBoundingClientRect(); return B[Math.min(B.length - 1, Math.max(0, Math.floor((e.clientX - r.left) / r.width * B.length)))].d }
  const pick = d => onPick?.(d === sel ? '' : d)
  function key (e) {
    const i = Math.max(0, B.findIndex(x => x.d === (hov || sel || t)))
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); setHov(B[Math.min(B.length - 1, Math.max(0, i + (e.key === 'ArrowRight' ? 1 : -1)))].d) }
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(B[i].d) }
  }
  const [um, varios] = NOMES[medida(f)]
  return (
    <div className="dbars">
      <p className="db-r" aria-live="polite">{cur ? <><span>{nomeDia(cur.d)}</span><b className="num">{eur(cur.v)}</b><span>{cur.n ? `${cur.n} ${cur.n === 1 ? um : varios}` : `sem ${varios}`}</span></> : top.v ? <><span>Dia com mais {varios}: {fmtD(top.d)}</span><b className="num">{eur(top.v)}</b></> : <span>Sem {varios} neste mês</span>}</p>
      <div ref={box} className="db-p" style={{ height }} role="slider" tabIndex={0} aria-label={`${varios} por dia`} aria-valuemin={1} aria-valuemax={B.length} aria-valuenow={cur ? +cur.d.slice(8) : 1} aria-valuetext={cur ? `${nomeDia(cur.d)}: ${eur(cur.v)}` : 'nenhum dia escolhido'}
        onPointerDown={e => { start.current = at(e); setHov(start.current) }} onPointerMove={e => setHov(at(e))} onPointerLeave={() => setHov('')} onPointerCancel={() => setHov('')}
        onPointerUp={e => { const d = at(e); if (e.pointerType !== 'mouse') setHov(''); pick(d) }} onKeyDown={key} onBlur={() => setHov('')}>
        {B.map(x => <i key={x.d} className={(x.d > t ? 'fut' : x.v > 0 ? '' : 'zero') + ((hov || sel) ? (x.d === (hov || sel) ? ' on' : ' off') : x.d === t ? ' on' : '')}><em style={{ height: x.v > 0 ? Math.max(4, x.v / max * 100) + '%' : 3 }} /></i>)}
      </div>
      <div className="db-x" aria-hidden="true">{B.map((x, i) => <span key={x.d}>{x.d === t ? 'hoje' : i % 7 === 0 && !(t.slice(0, 7) === month && Math.abs(+t.slice(8) - i - 1) < 3) ? i + 1 : ''}</span>)}</div>
    </div>
  )
}
