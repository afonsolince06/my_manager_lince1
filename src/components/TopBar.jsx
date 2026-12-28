import { useData } from '../lib/store.jsx'
import { monthName } from '../lib/format.js'
import { Icon } from './ui.jsx'
import { Link, NavLink } from 'react-router-dom'

/** mês, separadores do dinheiro e contas. back = página de onde se veio (nas páginas de detalhe, em vez dos separadores) */
export default function TopBar ({ back }) {
  const D = useData()
  const i = D.months.indexOf(D.month)
  return (
    <>
      <header className="top">
        <div className="top-r1">
          <div className="mpick">
            {back && <Link className="ibtn ghost" to={back} aria-label="Voltar"><Icon n="left" /></Link>}
            <label className="mname"><span>{monthName(D.month)}</span>
              <select aria-label="Escolher mês" value={D.month} onChange={e => D.setMonth(e.target.value)}>{D.months.map(m => <option key={m} value={m}>{monthName(m)}</option>)}</select>
            </label>
          </div>
          <div className="hub-ic">
            <button className="ibtn" type="button" aria-label="Mês anterior" disabled={i >= D.months.length - 1} onClick={() => D.setMonth(D.months[i + 1])}><Icon n="left" s={18} /></button>
            <button className="ibtn" type="button" aria-label="Mês seguinte" disabled={i <= 0} onClick={() => D.setMonth(D.months[i - 1])}><Icon n="right" s={18} /></button>
            {!back && <Link className="ibtn" to="/mais" aria-label="Mais opções e importar extrato"><Icon n="more" /></Link>}
          </div>
        </div>
        {!back && <nav className="stabs" aria-label="Dinheiro">{[['/dinheiro', 'Resumo'], ['/movimentos', 'Movimentos'], ['/amigos', 'Amigos']].map(([to, l]) => <NavLink key={to} to={to}>{l}</NavLink>)}</nav>}
      </header>
      {D.contas.length > 1 && (
        <div className="accs" role="group" aria-label="Conta">
          {[['', 'Todas'], ...D.contas.map(c => [c, c])].map(([v, l]) => <button key={v} type="button" aria-pressed={D.conta === v} onClick={() => D.setConta(v)}>{l}</button>)}
        </div>
      )}
    </>
  )
}
