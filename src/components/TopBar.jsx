import { useData } from '../lib/store.jsx'
import { monthName } from '../lib/format.js'
import { Icon } from './ui.jsx'
import { Link } from 'react-router-dom'

export default function TopBar ({ title, showAcc = true }) {
  const D = useData()
  const i = D.months.indexOf(D.month)
  return (
    <header className="top">
      <div className="top-r1">
        <div className="mpick">
          <button className="ibtn ghost" type="button" aria-label="Mês anterior" disabled={i >= D.months.length - 1} onClick={() => D.setMonth(D.months[i + 1])}><Icon n="left" /></button>
          <label className="mname"><span>{title || monthName(D.month)}</span>
            <select aria-label="Escolher mês" value={D.month} onChange={e => D.setMonth(e.target.value)}>{D.months.map(m => <option key={m} value={m}>{monthName(m)}</option>)}</select>
          </label>
          <button className="ibtn ghost" type="button" aria-label="Mês seguinte" disabled={i <= 0} onClick={() => D.setMonth(D.months[i - 1])}><Icon n="right" /></button>
        </div>
        <Link className="ibtn" to="/mais" aria-label="Mais opções"><Icon n="more" /></Link>
      </div>
      {showAcc && D.contas.length > 1 && (
        <div className="accs" role="group" aria-label="Conta">
          {[['', 'Todas'], ...D.contas.map(c => [c, c])].map(([v, l]) => <button key={v} type="button" aria-pressed={D.conta === v} onClick={() => D.setConta(v)}>{l}</button>)}
        </div>
      )}
    </header>
  )
}
