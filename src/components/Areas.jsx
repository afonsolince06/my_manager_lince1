import { useData } from '../lib/store.jsx'
import { AREAS_BASE } from '../lib/hub.js'

// áreas da vida: Pessoal, Universidade, JDC (+ as que o Afonso criar em preferencias.areas)
export function useAreas () {
  const D = useData()
  const extra = (D.prefs.areas || []).filter(a => !AREAS_BASE.some(b => b.id === a.id))
  return [...AREAS_BASE, ...extra]
}

export function AreaBar ({ compact }) {
  const D = useData(); const areas = useAreas()
  return (
    <div className={'areas' + (compact ? ' compact' : '')} role="group" aria-label="Área">
      <button type="button" aria-pressed={!D.area} onClick={() => D.setArea('')}>Tudo</button>
      {areas.map(a => <button key={a.id} type="button" aria-pressed={D.area === a.id} onClick={() => D.setArea(D.area === a.id ? '' : a.id)}><span aria-hidden="true">{a.e}</span> {a.id}</button>)}
    </div>
  )
}
