import { useEffect, useState } from 'react'
import { ls } from '../lib/store.jsx'
import { cat } from '../lib/categories.js'

export const Icon = ({ n, s = 20 }) => {
  const p = {
    chev: <path d="M9 5l7 7-7 7" />, down: <path d="M6 9l6 6 6-6" />, left: <path d="M15 5l-7 7 7 7" />, right: <path d="M9 5l7 7-7 7" />,
    home: <><path d="M4 11l8-7 8 7" /><path d="M6 10v10h12V10" /></>, list: <><path d="M8 6h12M8 12h12M8 18h12" /><circle cx="4" cy="6" r=".6" /><circle cx="4" cy="12" r=".6" /><circle cx="4" cy="18" r=".6" /></>,
    users: <><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20c.8-3.6 3.4-5.5 6.5-5.5s5.7 1.9 6.5 5.5" /><path d="M16 4.6a3.5 3.5 0 0 1 0 6.8M18.5 14.8c1.6.8 2.7 2.5 3 5.2" /></>,
    chat: <><path d="M4 5h16v11H9l-5 4z" /></>, plus: <path d="M12 5v14M5 12h14" />, x: <path d="M6 6l12 12M18 6L6 18" />, check: <path d="M5 12.5l4.5 4.5L19 7" />,
    mic: <><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3" /></>, send: <path d="M12 19V5M5 12l7-7 7 7" />,
    more: <><circle cx="5" cy="12" r="1" /><circle cx="12" cy="12" r="1" /><circle cx="19" cy="12" r="1" /></>, search: <><circle cx="11" cy="11" r="6.5" /><path d="M20 20l-4.2-4.2" /></>,
    edit: <path d="M4 20h4L19 9l-4-4L4 16zM14 6l4 4" />, sun: <><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></>,
    cal: <><rect x="4" y="5" width="16" height="15" rx="3" /><path d="M4 10h16M9 3v4M15 3v4" /></>,
    folder: <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />,
    euro: <><path d="M17.5 6.5A7 7 0 1 0 17.5 17.5" /><path d="M4 10.5h9M4 13.5h9" /></>,
    menu: <path d="M4 7h16M4 12h16M4 17h10" />,
    moon: <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />, upload: <><path d="M12 16V4M6 10l6-6 6 6" /><path d="M4 20h16" /></>,
    // categorias
    food: <><path d="M7 3v18M4 3v5a3 3 0 0 0 6 0V3" /><path d="M17 21v-7M17 14c-2 0-3-1.6-3-5s1.2-6 3-6z" /></>,
    car: <><path d="M4 16v-3.5l2-5.5a2 2 0 0 1 1.9-1.3h8.2A2 2 0 0 1 18 7l2 5.5V16a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 16z" /><path d="M4.5 12h15M6 17.5v2M18 17.5v2M7.5 14.8h.01M16.5 14.8h.01" /></>,
    cap: <><path d="M2.5 9.5L12 5l9.5 4.5L12 14z" /><path d="M6.5 11.5V16c1.5 1.5 3.4 2.2 5.5 2.2s4-.7 5.5-2.2v-4.5M21.5 9.5V15" /></>,
    party: <><path d="M5 4h14l-7 8z" /><path d="M12 12v8M8 20h8" /></>,
    gym: <><path d="M7 7v10M17 7v10M4 9.5v5M20 9.5v5M7 12h10" /></>,
    cart: <><path d="M3 4h2.5l2.2 11h10l2-8H6.2" /><circle cx="9" cy="19" r="1.3" /><circle cx="17" cy="19" r="1.3" /></>,
    repeat: <><path d="M5 11a7 7 0 0 1 12-4l2 2M19 13a7 7 0 0 1-12 4l-2-2" /><path d="M19 5v4h-4M5 19v-4h4" /></>,
    heart: <path d="M12 20s-7.5-4.6-7.5-10A4.2 4.2 0 0 1 12 7.5 4.2 4.2 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10z" />,
    bag: <><path d="M5 8h14l-1 12H6z" /><path d="M9 10V7a3 3 0 0 1 6 0v3" /></>,
    help: <><path d="M9 9a3 3 0 1 1 4.2 2.8c-.8.4-1.2 1-1.2 2" /><path d="M12 17.5h.01" /></>,
    dice: <><rect x="4" y="4" width="16" height="16" rx="4" /><path d="M9 9h.01M15 15h.01M12 12h.01M15 9h.01M9 15h.01" /></>,
    swap: <path d="M4 8h15l-4-4M20 16H5l4 4" />,
    income: <><path d="M12 4v11M7 10.5l5 5 5-5" /><path d="M5 20h14" /></>,
    // áreas e ações
    leaf: <><path d="M5 19c0-9 5-14 15-14 0 10-5 14.5-11.5 14.5C6.5 19.5 5 19 5 19z" /><path d="M5 19c2-4 5-6.5 9-8" /></>,
    brief: <><rect x="3" y="7" width="18" height="13" rx="2.5" /><path d="M9 7V5.5A1.5 1.5 0 0 1 10.5 4h3A1.5 1.5 0 0 1 15 5.5V7M3 12.5h18" /></>,
    clock: <><circle cx="12" cy="12" r="8" /><path d="M12 7.5V12l3 2" /></>, flag: <path d="M6 21V4h11l-2 4 2 4H6" />,
    target: <><circle cx="12" cy="12" r="8" /><circle cx="12" cy="12" r="3.5" /></>, note: <><path d="M5 4h14v11l-5 5H5z" /><path d="M14 20v-5h5M8.5 9h7M8.5 13H12" /></>,
    star: <path d="M12 4l2.4 5 5.6.7-4.1 3.8 1.1 5.5-5-2.8-5 2.8 1.1-5.5L4 9.7 9.6 9z" />, spark: <path d="M12 3c.6 5 3 7.9 8 9-5 1.1-7.4 4-8 9-.6-5-3-7.9-8-9 5-1.1 7.4-4 8-9z" />,
    gear: <><circle cx="12" cy="12" r="3" /><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M5.6 18.4l2.1-2.1M16.3 7.7l2.1-2.1" /></>,
    game: <><rect x="3" y="7" width="18" height="11" rx="5" /><path d="M8 10.5v4M6 12.5h4M15.5 11.5h.01M17.5 14h.01" /></>, out: <><path d="M10 4H5v16h5M14 8l4 4-4 4M18 12H9" /></>,
    inbox: <><path d="M4 13l2.5-8h11L20 13v6H4z" /><path d="M4 13h5l1 2.5h4l1-2.5h5" /></>, chart: <path d="M5 20v-7M12 20V5M19 20v-10" />
  }[n]
  return <svg className="ic" width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{p}</svg>
}

const AV = ['#BCE1FF', '#f6c9d9', '#c6efdc', '#f7e3b5', '#d9d1fb', '#ffd3c2', '#cfe9f5', '#e3f0c3']
const avColor = k => { let h = 0; for (const ch of k) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return AV[h % AV.length] }
const initials = n => n.replace(/[^A-Za-zÀ-ú ]/g, '').split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0].toUpperCase()).join('') || '?'
export const Avatar = ({ name, size = 40 }) => <span className="av" style={{ background: avColor(name), width: size, height: size, fontSize: size * 0.34 }}>{initials(name)}</span>
// ícone da categoria sobre a cor dela (o que deixa ler uma lista de movimentos num relance)
export const CatTile = ({ id, size = 40 }) => <span className="ctile" style={{ '--c': cat(id).cor, width: size, height: size }}><Icon n={cat(id).ic || 'help'} s={Math.round(size * 0.5)} /></span>
export const CatDot = ({ id }) => <span className="dot" style={{ background: cat(id).cor }} />

// secção que abre e fecha; lembra-se do estado
export function Section ({ id, title, right, children, defaultOpen = true, plain, style }) {
  const [open, setOpen] = useState(() => ls.get('sec:' + id, defaultOpen))
  useEffect(() => { ls.set('sec:' + id, open) }, [id, open])
  return (
    <section className={(plain ? 'sec plain' : 'card sec') + (open ? ' open' : '')} style={style}>
      <button className="sec-h" type="button" aria-expanded={open} onClick={() => setOpen(o => !o)}>
        <h2>{title}</h2>{right && <span className="hint">{right}</span>}<Icon n="down" s={18} />
      </button>
      {open && <div className="sec-b">{children}</div>}
    </section>
  )
}

export function Sheet ({ title, onClose, children }) {
  useEffect(() => {
    const k = e => { if (e.key === 'Escape') onClose() }
    addEventListener('keydown', k); document.body.classList.add('lock')
    return () => { removeEventListener('keydown', k); document.body.classList.remove('lock') }
  }, [onClose])
  return (
    <div className="sheet-wrap" onClick={e => { if (e.target === e.currentTarget) onClose() }}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label={title}>
        <div className="sheet-h"><h2>{title}</h2><button className="ibtn" type="button" aria-label="Fechar" onClick={onClose}><Icon n="x" /></button></div>
        <div className="sheet-b">{children}</div>
      </div>
    </div>
  )
}

export function Seg ({ value, onChange, options, small }) {
  return <div className={'seg' + (small ? ' small' : '')} role="group">{options.map(([v, l]) => <button key={v} type="button" aria-pressed={value === v} onClick={() => onChange(v)}>{l}</button>)}</div>
}

export function Money ({ c, signed, big }) {
  const s = new Intl.NumberFormat('pt-PT', { style: 'currency', currency: 'EUR' }).format(Math.abs(c || 0) / 100)
  const i = s.lastIndexOf(',')
  const sign = signed && c ? (c > 0 ? '+' : '−') : ''
  return <span className={'num' + (big ? ' big' : '')}>{sign}{i < 0 ? s : <>{s.slice(0, i)}<span className="cents">{s.slice(i)}</span></>}</span>
}

let toastSet = null
export function Toaster () {
  const [t, setT] = useState(null)
  useEffect(() => { toastSet = setT; return () => { toastSet = null } }, [])
  useEffect(() => { if (!t) return; const h = setTimeout(() => setT(null), t.undo ? 8000 : 3500); return () => clearTimeout(h) }, [t])
  if (!t) return null
  return <div className="toast" role="status"><span>{t.text}</span>{t.undo && <button type="button" onClick={() => { t.undo(); setT(null) }}>Anular</button>}<button type="button" className="tclose" aria-label="Fechar" onClick={() => setT(null)}>✕</button></div>
}
export const toast = (text, undo) => toastSet && toastSet({ text, undo, k: Math.random() })
