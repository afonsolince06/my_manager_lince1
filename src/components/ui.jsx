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
    moon: <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />, upload: <><path d="M12 16V4M6 10l6-6 6 6" /><path d="M4 20h16" /></>
  }[n]
  return <svg className="ic" width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{p}</svg>
}

const AV = ['#BCE1FF', '#f6c9d9', '#c6efdc', '#f7e3b5', '#d9d1fb', '#ffd3c2', '#cfe9f5', '#e3f0c3']
const avColor = k => { let h = 0; for (const ch of k) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return AV[h % AV.length] }
const initials = n => n.replace(/[^A-Za-zÀ-ú ]/g, '').split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0].toUpperCase()).join('') || '?'
export const Avatar = ({ name, size = 40 }) => <span className="av" style={{ background: avColor(name), width: size, height: size, fontSize: size * 0.34 }}>{initials(name)}</span>
export const CatDot = ({ id }) => <span className="dot" style={{ background: cat(id).cor }} />

// secção que abre e fecha; lembra-se do estado
export function Section ({ id, title, right, children, defaultOpen = true }) {
  const [open, setOpen] = useState(() => ls.get('sec:' + id, defaultOpen))
  useEffect(() => { ls.set('sec:' + id, open) }, [id, open])
  return (
    <section className={'card sec' + (open ? ' open' : '')}>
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
