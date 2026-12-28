import { useState } from 'react'
import { supa } from '../lib/supabase.js'

export default function Login () {
  const [mode, setMode] = useState('in')
  const [email, setEmail] = useState('')
  const [pw, setPw] = useState('')
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)
  async function go (e) {
    e.preventDefault(); setBusy(true); setMsg('')
    const r = mode === 'in' ? await supa.auth.signInWithPassword({ email, password: pw }) : await supa.auth.signUp({ email, password: pw })
    if (r.error) setMsg(r.error.message === 'Invalid login credentials' ? 'Email ou palavra-passe errados.' : r.error.message === 'Email not confirmed' ? 'A conta ainda não foi ativada. Avisa o Claude para a ativar.' : r.error.message)
    else if (mode === 'up' && !r.data.session) setMsg('Conta criada. Diz ao Claude que já está, para ele a ativar e te dar acesso aos dados.')
    setBusy(false)
  }
  return (
    <div className="login">
      <div className="logo">€</div>
      <h1>O teu dia e o teu dinheiro</h1>
      <form onSubmit={go} className="card">
        <label className="field">Email<input type="email" autoComplete="email" required value={email} onChange={e => setEmail(e.target.value)} /></label>
        <label className="field">Palavra-passe<input type="password" autoComplete={mode === 'in' ? 'current-password' : 'new-password'} required minLength={8} value={pw} onChange={e => setPw(e.target.value)} /></label>
        <button className="btn primary" disabled={busy}>{mode === 'in' ? 'Entrar' : 'Criar conta'}</button>
        {msg && <p className="note">{msg}</p>}
      </form>
      <button className="linkbtn" type="button" onClick={() => { setMode(mode === 'in' ? 'up' : 'in'); setMsg('') }}>{mode === 'in' ? 'Primeira vez? Criar conta' : 'Já tenho conta'}</button>
    </div>
  )
}
