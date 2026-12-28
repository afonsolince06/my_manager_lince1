import { useEffect, useRef } from 'react'
import { CATS } from '../lib/categories.js'
import { Icon } from './ui.jsx'

/** categorias em botões com ícone; so = lista de ids a mostrar, vazio = permite não escolher nenhuma */
export default function CatPick ({ value, onChange, so, vazio }) {
  const box = useRef(null)
  useEffect(() => { const b = box.current; const el = b?.querySelector('[aria-pressed="true"]'); if (el) b.scrollLeft = el.offsetLeft - b.clientWidth / 2 + el.clientWidth / 2 }, [])
  return (
    <div className="cpick" ref={box} role="group" aria-label="Categoria">
      {CATS.filter(c => !so || so.includes(c.id) || c.id === value).map(c => (
        <button key={c.id} type="button" style={{ '--c': c.cor }} aria-pressed={value === c.id} onClick={() => onChange(vazio && value === c.id ? '' : c.id)}><Icon n={c.ic} s={18} />{c.nome}</button>
      ))}
    </div>
  )
}
