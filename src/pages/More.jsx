import { useState } from 'react'
import { Link } from 'react-router-dom'
import { supa } from '../lib/supabase.js'
import { useData, ls } from '../lib/store.jsx'
import { Icon, toast } from '../components/ui.jsx'
import { fluxoOf, ruleFor } from '../lib/categories.js'
import { FLUXO } from '../lib/store.jsx'
import WidgetCard from '../components/WidgetCard.jsx'

export default function More ({ theme, setTheme }) {
  const D = useData()
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')
  async function importFile (file) {
    setBusy(true); setMsg('')
    try {
      const j = JSON.parse(await file.text())
      const rows = (j.movimentos || []).map(r => { const k = ruleFor(r.descricao, r.pessoa); const x = k ? { ...r, ...k, fluxo: FLUXO[fluxoOf(k.categoria)] } : r; return { ...x, origem: 'extrato', confirmado: true } })
      if (!rows.length) throw new Error('o ficheiro não tem movimentos')
      for (let i = 0; i < rows.length; i += 500) { const { error } = await supa.from('movimentos').upsert(rows.slice(i, i + 500), { onConflict: 'chave_extrato', ignoreDuplicates: true }); if (error) throw error }
      if (j.saldos?.length) { const { error } = await supa.from('saldos').upsert(j.saldos); if (error) throw error }
      await D.reload(); setMsg(`Importei o extrato: ${rows.length} movimentos (os repetidos foram ignorados).`)
    } catch (e) { setMsg('Não consegui importar: ' + e.message) }
    setBusy(false)
  }
  return (
    <>
      <header className="top"><div className="top-r1"><Link className="ibtn ghost" to="/" aria-label="Voltar"><Icon n="left" /></Link><h1 className="ptitle">Mais</h1><span /></div></header>
      <section className="card">
        <div className="ch"><h2>Importar extrato</h2></div>
        <p className="note">No PC, corre <code>python -m finlab site --month AAAA-MM</code>. Cria o ficheiro <code>data/site/extrato_AAAA-MM.json</code>. Escolhe-o aqui. Os registos que já tinhas e batem com o extrato deixam de contar a dobrar.</p>
        <label className="btn primary file"><Icon n="upload" s={18} /> Escolher ficheiro<input type="file" accept=".json,application/json" disabled={busy} onChange={e => e.target.files[0] && importFile(e.target.files[0])} /></label>
        {msg && <p className="note">{msg}</p>}
      </section>
      <WidgetCard />
      <section className="card">
        <div className="ch"><h2>Aspeto</h2></div>
        <div className="seg">{[['auto', 'Automático'], ['dark', 'Escuro'], ['light', 'Claro']].map(([v, l]) => <button key={v} type="button" aria-pressed={theme === v} onClick={() => setTheme(v)}>{l}</button>)}</div>
      </section>
      <section className="card">
        <div className="ch"><h2>Conta</h2></div>
        <p className="note">{D.all.length} movimentos guardados{D.fimExtrato ? ` · extratos até ${D.fimExtrato.split('-').reverse().join('/')}` : ''}.</p>
        <button className="btn" type="button" onClick={async () => { await supa.auth.signOut(); toast('Saíste.') }}>Terminar sessão</button>
      </section>
    </>
  )
}
