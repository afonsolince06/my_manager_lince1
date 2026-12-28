import { useData } from '../lib/store.jsx'
import { AREAS_BASE, areaInfo } from '../lib/hub.js'
import { Icon } from './ui.jsx'

// áreas da vida: Pessoal, Universidade, JDC (+ as que o Afonso criar em preferencias.areas)
export function useAreas () {
  const D = useData()
  const extra = (D.prefs.areas || []).filter(a => !AREAS_BASE.some(b => b.id === a.id))
  return [...AREAS_BASE, ...extra]
}
/** ícone da área (as criadas por ele usam o emoji que escolheu) */
export function AreaIcon ({ id, s = 16 }) {
  const areas = useAreas(); const a = areas.find(x => x.id === id) || areaInfo(id)
  return a.ic ? <Icon n={a.ic} s={s} /> : id ? <span aria-hidden="true">{a.e}</span> : <Icon n="inbox" s={s} />
}

/** conta: {area: texto} para mostrar ao lado do nome, ex.: quantas faltam hoje */
export function AreaBar ({ conta = {} }) {
  const D = useData(); const areas = useAreas()
  return (
    <div className="areas" role="group" aria-label="Área">
      <button type="button" aria-pressed={!D.area} onClick={() => D.setArea('')}>Tudo</button>
      {areas.map(a => <button key={a.id} type="button" aria-pressed={D.area === a.id} onClick={() => D.setArea(D.area === a.id ? '' : a.id)}><AreaIcon id={a.id} />{a.id}{conta[a.id] && <small className="num">{conta[a.id]}</small>}</button>)}
    </div>
  )
}
