import { eur, MES, monthName } from '../lib/format.js'
import { medida } from '../lib/dias.js'

/** uma barra por mês, com o valor por cima; tocar num mês chama onPick */
export default function MonthBars ({ meses, sel, onPick, f = '' }) {
  const max = Math.max(1, ...meses.map(x => x.v))
  return (
    <div className="mbars" role="group" aria-label={`${medida(f)} por mês`}>
      {meses.map(x => (
        <button key={x.m} type="button" aria-pressed={sel === x.m} aria-label={`${monthName(x.m)}: ${eur(x.v)}`} onClick={() => onPick(x.m)}>
          <b className="num">{Math.round(x.v / 100)} €</b>
          <span><i style={{ height: x.v > 0 ? Math.max(3, x.v / max * 100) + '%' : 3 }} /></span>
          <small>{MES[+x.m.slice(5) - 1]}</small>
        </button>
      ))}
    </div>
  )
}
