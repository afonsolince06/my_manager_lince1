import { useEffect, useState } from 'react'
import { BrowserRouter, NavLink, Route, Routes, useLocation } from 'react-router-dom'
import { DataProvider, useData, useSession, ls } from './lib/store.jsx'
import { supa } from './lib/supabase.js'
import { Icon, Toaster, toast } from './components/ui.jsx'
import Login from './pages/Login.jsx'
import Hub from './pages/Hub.jsx'
import Money from './pages/Money.jsx'
import Projects, { ProjectPage } from './pages/Projects.jsx'
import Movements from './pages/Movements.jsx'
import { Friends, Person } from './pages/Friends.jsx'
import Category from './pages/Category.jsx'
import Assistant from './pages/Assistant.jsx'
import More from './pages/More.jsx'
import Day from './pages/Day.jsx'
import Sleep from './pages/Sleep.jsx'
import Island from './components/Island.jsx'

function useTheme () {
  const [t, setT] = useState(() => ls.get('tema', 'auto'))
  useEffect(() => {
    const apply = () => { const dark = t === 'dark' || (t === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches); document.documentElement.dataset.theme = dark ? 'dark' : 'light'; document.querySelector('meta[name=theme-color]')?.setAttribute('content', dark ? '#0b0a0a' : '#f3f2ef') }
    apply(); ls.set('tema', t)
    const mq = matchMedia('(prefers-color-scheme: dark)'); mq.addEventListener('change', apply); return () => mq.removeEventListener('change', apply)
  }, [t])
  return [t, setT]
}
function ScrollTop () { const { pathname } = useLocation(); useEffect(() => { window.scrollTo(0, 0) }, [pathname]); return null }

function Shell ({ theme, setTheme }) {
  const D = useData()
  useEffect(() => {
    if (D.loading) return
    const run = () => D.importInbox()
    run(); const v = () => { if (!document.hidden) run() }
    document.addEventListener('visibilitychange', v); return () => document.removeEventListener('visibilitychange', v)
  }, [D.loading])
  if (D.error) return <div className="center"><p>Não consegui ler os dados: {D.error}</p></div>
  if (D.loading) return <div className="center"><div className="spin" /></div>
  if (!D.all.length) return <div className="center"><p>Ainda não tens acesso aos dados. Diz ao Claude que já criaste a conta.</p><button className="btn" onClick={() => supa.auth.signOut()}>Sair</button></div>
  return (
    <>
      <ScrollTop />
      <main className="wrap">
        <Routes>
          <Route path="/" element={<Hub />} />
          <Route path="/dinheiro" element={<Money />} />
          <Route path="/projetos" element={<Projects />} />
          <Route path="/projetos/:id" element={<ProjectPage />} />
          <Route path="/movimentos" element={<Movements />} />
          <Route path="/amigos" element={<Friends />} />
          <Route path="/amigos/:nome" element={<Person />} />
          <Route path="/categoria/:id" element={<Category />} />
          <Route path="/dia" element={<Day />} />
          <Route path="/sono" element={<Sleep />} />
          <Route path="/assistente" element={<Assistant />} />
          <Route path="/mais" element={<More theme={theme} setTheme={setTheme} />} />
          <Route path="*" element={<Hub />} />
        </Routes>
      </main>
      <Island />
      <nav className="tabs" aria-label="Secções">
        {[['/', 'home', 'Início'], ['/dia', 'cal', 'Dia'], ['/projetos', 'folder', 'Projetos'], ['/dinheiro', 'euro', 'Dinheiro'], ['/assistente', 'chat', 'Assistente']].map(([to, ic, l]) => (
          <NavLink key={to} to={to} end={to === '/'}><Icon n={ic} s={22} /><span>{l}</span></NavLink>
        ))}
      </nav>
    </>
  )
}

export default function App () {
  const session = useSession()
  const [theme, setTheme] = useTheme()
  return (
    <BrowserRouter>
      {session === undefined ? <div className="center"><div className="spin" /></div>
        : !session ? <Login />
          : <DataProvider key={session.user.id}><Shell theme={theme} setTheme={setTheme} /></DataProvider>}
      <Toaster />
    </BrowserRouter>
  )
}
