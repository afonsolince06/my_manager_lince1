// Navegação: pílula flutuante (encolhe no scroll), + que cresce num menu com pesquisa, atalhos ao carregar sem largar,
// deslizar entre abas, deslizar para voltar e gaveta lateral.
import { useEffect, useRef, useState } from 'react'
import { NavLink, useLocation, useNavigate } from 'react-router-dom'
import { useData } from '../lib/store.jsx'
import { norm, fmtD } from '../lib/format.js'
import { AreaIcon } from './Areas.jsx'
import { Icon, Avatar } from './ui.jsx'
import Me from './Me.jsx'
import { TxList } from './Tx.jsx'
import { juntarPares } from '../lib/model.js'
import { NewTaskSheet } from './Tasks.jsx'
import { supa } from '../lib/supabase.js'
import { diaHoje } from '../lib/format.js'

export const TABS = [['/', 'home', 'Início'], ['/dia', 'cal', 'Dia'], ['/projetos', 'folder', 'Projetos'], ['/dinheiro', 'euro', 'Dinheiro'], ['/assistente', 'chat', 'Assistente']]
// páginas que pertencem ao Dinheiro: a aba fica acesa nelas
const noDinheiro = p => /^\/(movimentos|amigos|categoria)/.test(p)
const tabOf = p => (p === '/' ? 0 : TABS.findIndex(([to], i) => i > 0 && p === to))
const ask = q => '/assistente?q=' + encodeURIComponent(q)
const addDays = n => { const d = new Date(diaHoje() + 'T12:00'); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10) }

// atalhos de cada aba (carregar sem largar)
const SHORT = {
  '/': [['spark', 'Planear o dia', ask('Planeia o meu dia')], ['check', 'Nova tarefa', 'task'], ['search', 'Pesquisar', 'search']],
  '/dia': [['moon', 'Registar sono', '/sono'], ['check', 'Nova tarefa', 'task'], ['target', 'Em que me focar?', ask('Em que me devo focar?')]],
  '/projetos': [['folder', 'Novo projeto', '/projetos?novo=1'], ['note', 'Nova nota', '/projetos?nota=novo'], ['clock', 'Exame ou entrega', 'exam']],
  '/dinheiro': [['euro', 'Registar gasto', '/assistente'], ['list', 'Movimentos', '/movimentos'], ['users', 'Amigos', '/amigos']],
  '/assistente': [['chart', 'Resumo da semana', ask('Resumo da semana')], ['clock', 'Próximos prazos', ask('Próximos prazos')], ['car', 'Gasto em TVDE', ask('Quanto gastei em TVDE este mês?')]]
}
const MENU = [['euro', 'Gasto', '/assistente'], ['check', 'Tarefa', 'task'], ['cap', 'Exame', 'exam'], ['note', 'Nota', '/projetos?nota=novo'], ['folder', 'Projeto', '/projetos?novo=1'], ['moon', 'Sono', '/sono']]

function useScrollState () {
  const [mini, setMini] = useState(false)
  useEffect(() => {
    let last = window.scrollY, acc = 0
    const on = () => {
      const y = window.scrollY, dy = y - last; last = y
      document.documentElement.dataset.scrolled = y > 36 ? '1' : ''
      acc = Math.sign(dy) === Math.sign(acc) ? acc + dy : dy
      if (y < 40) setMini(false); else if (acc > 24) setMini(true); else if (acc < -16) setMini(false)
    }
    addEventListener('scroll', on, { passive: true }); return () => removeEventListener('scroll', on)
  }, [])
  return [mini, setMini]
}

function Search ({ onClose }) {
  const D = useData(); const nav = useNavigate()
  const [q, setQ] = useState('')
  const n = norm(q.trim())
  const has = s => norm(s).includes(n)
  const T = n.length < 2 ? [] : D.tarefas.filter(t => has([t.titulo, t.projeto, t.area, t.nota].join(' '))).slice(0, 8)
  const P = n.length < 2 ? [] : D.projetos.filter(p => has([p.nome, p.area, p.nota].join(' '))).slice(0, 6)
  const N = n.length < 2 ? [] : D.notas.filter(x => has(x.titulo + ' ' + x.corpo)).slice(0, 6)
  const M = n.length < 2 ? [] : juntarPares(D.all.filter(r => has([r.descricao, r.pessoa, r.categoria, r.subcategoria, r.nota].join(' '))), D.all).slice(0, 30)
  const P2 = n.length < 2 ? [] : D.pessoas.filter(p => has(p)).slice(0, 4)
  const go = to => { onClose(); nav(to) }
  const none = n.length >= 2 && !T.length && !P.length && !N.length && !M.length && !P2.length
  return (
    <div className="srch-wrap" onClick={e => { if (e.target === e.currentTarget) onClose() }}>
      <div className="srch" role="dialog" aria-label="Pesquisar">
        <div className="srch-res">
          {n.length < 2 && <p className="empty">Procura em movimentos, pessoas, tarefas, projetos e notas.</p>}
          {none && <p className="empty">Nada encontrado para «{q}».</p>}
          {P2.length > 0 && <><h3 className="sub-h">Pessoas</h3><ul className="plist">{P2.map(p => <li key={p}><button type="button" className="sr-row" onClick={() => go('/amigos/' + encodeURIComponent(p))}><Avatar name={p} size={32} /><span>{p}</span></button></li>)}</ul></>}
          {P.length > 0 && <><h3 className="sub-h">Projetos</h3>{P.map(p => <button key={p.id} type="button" className="sr-row" onClick={() => go('/projetos/' + p.id)}><AreaIcon id={p.area} /><span>{p.nome}</span></button>)}</>}
          {T.length > 0 && <><h3 className="sub-h">Tarefas</h3>{T.map(t => <button key={t.id} type="button" className="sr-row" onClick={() => go(t.projeto && D.projetos.find(p => p.nome === t.projeto) ? '/projetos/' + D.projetos.find(p => p.nome === t.projeto).id : '/dia')}><span>{t.feito ? '✓' : '○'}</span><span>{t.titulo}<small>{[t.data && fmtD(t.data), t.area, t.projeto].filter(Boolean).join(' · ')}</small></span></button>)}</>}
          {N.length > 0 && <><h3 className="sub-h">Notas</h3>{N.map(x => <button key={x.id} type="button" className="sr-row" onClick={() => go('/projetos?nota=' + x.id)}><Icon n="note" s={16} /><span>{x.titulo || 'Sem título'}</span></button>)}</>}
          {M.length > 0 && <><h3 className="sub-h">Movimentos</h3><TxList rows={M} grouped={false} limit={30} /></>}
        </div>
        <label className="srch-in"><Icon n="search" s={18} /><input autoFocus value={q} onChange={e => setQ(e.target.value)} placeholder="Pesquisar" enterKeyHint="search" /><button type="button" className="linkbtn" onClick={onClose}>Fechar</button></label>
      </div>
    </div>
  )
}

function Drawer ({ onClose }) {
  const nav = useNavigate(); const D = useData()
  const go = to => { onClose(); nav(to) }
  const L = [['list', 'Movimentos', '/movimentos'], ['users', 'Amigos', '/amigos'], ['moon', 'Sono', '/sono'], ['folder', 'Projetos', '/projetos'], ['euro', 'Dinheiro', '/dinheiro'], ['game', 'Jogo e tarefas', '/dia'], ['gear', 'Mais (importar, tema)', '/mais']]
  return (
    <div className="drw-wrap" onClick={e => { if (e.target === e.currentTarget) onClose() }}>
      <nav className="drw" aria-label="Menu">
        <p className="drw-h">{D.prefs.nome || 'Menu'}</p>
        {L.map(([e, l, to]) => <button key={to} type="button" onClick={() => go(to)}><Icon n={e} />{l}</button>)}
        <button type="button" className="drw-out" onClick={() => { onClose(); supa.auth.signOut() }}><Icon n="out" />Terminar sessão</button>
      </nav>
    </div>
  )
}

export default function Nav () {
  const loc = useLocation(); const nav = useNavigate()
  const [mini, setMini] = useScrollState()
  const [menu, setMenu] = useState(false)
  const [search, setSearch] = useState(false)
  const [drawer, setDrawer] = useState(false)
  const [hold, setHold] = useState(null) // índice da aba com atalhos abertos
  const [sheet, setSheet] = useState(null)
  const timer = useRef(null); const held = useRef(false)
  const cur = tabOf(loc.pathname)
  useEffect(() => { setMenu(false); setHold(null); setMini(false) }, [loc.pathname])
  useEffect(() => { const o = () => setDrawer(true); addEventListener('open-drawer', o); return () => removeEventListener('open-drawer', o) }, [])

  const act = to => {
    setMenu(false); setHold(null)
    if (to === 'task') setSheet({})
    else if (to === 'exam') setSheet({ tipo: 'exame', area: 'Universidade', data: addDays(7) })
    else if (to === 'search') setSearch(true)
    else nav(to)
  }

  // deslizar: entre abas (nas páginas principais) ou para voltar (nas outras); da borda esquerda abre a gaveta
  useEffect(() => {
    let s = null
    const scrollsX = el => { for (let e = el; e && e !== document.body; e = e.parentElement) { if (e.scrollWidth > e.clientWidth + 2 && /(auto|scroll)/.test(getComputedStyle(e).overflowX)) return true } return false }
    const start = e => {
      const t = e.touches[0]; const el = e.target
      if (e.touches.length > 1 || el.closest('input,textarea,select,.sheet,.srch,.drw,.island,.tabs2,.mmap,.dbars,.bal-chart') || scrollsX(el)) { s = null; return }
      s = { x: t.clientX, y: t.clientY, t: Date.now() }
    }
    const end = e => {
      if (!s) return; const t = e.changedTouches[0]; const dx = t.clientX - s.x, dy = t.clientY - s.y; const fast = Date.now() - s.t < 600
      const edge = s.x < 28; s = null
      if (!fast || Math.abs(dx) < 70 || Math.abs(dx) < Math.abs(dy) * 2) return
      const i = tabOf(location.pathname)
      if (i < 0) { if (dx > 0) history.length > 1 ? nav(-1) : nav('/'); return }
      if (dx > 0 && edge) { setDrawer(true); return }
      const j = i + (dx < 0 ? 1 : -1)
      if (j >= 0 && j < TABS.length) { document.documentElement.dataset.dir = dx < 0 ? 'l' : 'r'; nav(TABS[j][0]) }
    }
    addEventListener('touchstart', start, { passive: true }); addEventListener('touchend', end, { passive: true })
    return () => { removeEventListener('touchstart', start); removeEventListener('touchend', end) }
  }, [nav])

  const down = i => { held.current = false; clearTimeout(timer.current); timer.current = setTimeout(() => { held.current = true; setHold(i); navigator.vibrate?.(12) }, 450) }
  const up = () => clearTimeout(timer.current)
  const onChat = loc.pathname.startsWith('/assistente')

  return (
    <>
      {(menu || hold != null) && <div className="nav-veil" onClick={() => { setMenu(false); setHold(null) }} />}
      {hold != null && (
        <div className="hold-m" role="menu" style={{ '--i': hold }}>
          <p>{TABS[hold][2]}</p>
          {SHORT[TABS[hold][0]].map(([e, l, to]) => <button key={l} type="button" role="menuitem" onClick={() => act(to)}><Icon n={e} />{l}</button>)}
        </div>
      )}
      <div className={'tabs2' + (mini && !menu ? ' shrunk' : '') + (onChat ? ' chat' : '')}>
        <nav className="pill" aria-label="Secções">
          {TABS.map(([to, ic, l], i) => (
            <NavLink key={to} to={to} end={to === '/'} className={({ isActive }) => (isActive || (to === '/dinheiro' && noDinheiro(loc.pathname)) ? 'active' : '')}
              onPointerDown={() => down(i)} onPointerUp={up} onPointerLeave={up} onContextMenu={e => e.preventDefault()}
              onClick={e => { if (held.current) { e.preventDefault(); held.current = false } else if (mini) setMini(false) }}>
              <span className={'tab-ic' + (cur === i ? ' pop' : '')} key={cur === i ? 'on' : 'off'}>{ic === 'chat' ? <Me size={26} /> : <Icon n={ic} s={22} />}</span><span className="tab-l">{l}</span>
            </NavLink>
          ))}
        </nav>
        <div className={'plus' + (menu ? ' open' : '')}>
          {menu && (
            <div className="plus-m">
              <button type="button" className="plus-s" onClick={() => act('search')}><Icon n="search" s={18} /> Pesquisar tudo</button>
              <div className="plus-g">{MENU.map(([e, l, to]) => <button key={l} type="button" onClick={() => act(to)}><Icon n={e} />{l}</button>)}</div>
            </div>
          )}
          <button type="button" className="plus-b" aria-label={menu ? 'Fechar' : 'Adicionar ou pesquisar'} aria-expanded={menu} onClick={() => setMenu(m => !m)}><Icon n="plus" s={24} /></button>
        </div>
      </div>
      {search && <Search onClose={() => setSearch(false)} />}
      {drawer && <Drawer onClose={() => setDrawer(false)} />}
      {sheet && <NewTaskSheet preset={sheet} onClose={() => setSheet(null)} />}
    </>
  )
}
