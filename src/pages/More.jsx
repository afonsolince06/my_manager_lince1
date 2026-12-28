import { useState } from 'react'
import { Link } from 'react-router-dom'
import { supa } from '../lib/supabase.js'
import { useData } from '../lib/store.jsx'
import { Icon, toast } from '../components/ui.jsx'
import { fluxoOf, ruleFor } from '../lib/categories.js'
import { FLUXO } from '../lib/store.jsx'
import { paraCSV } from '../lib/frequentes.js'
import { cap, MESES } from '../lib/format.js'
import WidgetCard from '../components/WidgetCard.jsx'

export default function More ({ theme, setTheme }) {
  const D = useData()
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')
  const [nome, setNome] = useState(D.prefs.nome || '')
  function exportar (rows, nomeF) {
    if (!rows.length) return toast('Não há movimentos para exportar.')
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([paraCSV(rows)], { type: 'text/csv;charset=utf-8' })); a.download = `movimentos_${nomeF}.csv`; a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 5000)
  }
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
      <div className="cols">
      <div className="col">
      <section className="card">
        <div className="ch"><h2>Aspeto</h2></div>
        <div className="seg">{[['auto', 'Automático'], ['dark', 'Escuro'], ['light', 'Claro']].map(([v, l]) => <button key={v} type="button" aria-pressed={theme === v} onClick={() => setTheme(v)}>{l}</button>)}</div>
        <form className="nome" onSubmit={async e => { e.preventDefault(); try { await D.setPref('nome', nome.trim()); toast('Guardado.') } catch (er) { toast('Não guardei: ' + er.message) } }}>
          <label className="field">Como te trato<input value={nome} maxLength={30} autoComplete="off" placeholder="O teu primeiro nome" onChange={e => setNome(e.target.value)} /></label>
          <button className="btn" type="submit" disabled={nome.trim() === (D.prefs.nome || '')}>Guardar</button>
        </form>
      </section>
      <section className="card">
        <div className="ch"><h2>Levar os movimentos para o Excel</h2></div>
        <p className="note">Descarrega um ficheiro CSV com a data, a descrição, o valor, a categoria, a pessoa e a conta. Fica só no teu dispositivo.</p>
        <div className="row2"><button className="btn" type="button" onClick={() => exportar(D.doMes.filter(r => r.estado !== 'no extrato'), D.month)}>{cap(MESES[+D.month.slice(5) - 1])}</button><button className="btn" type="button" onClick={() => exportar(D.all.filter(r => r.estado !== 'no extrato'), 'tudo')}>Tudo</button></div>
      </section>
      <section className="card">
        <div className="ch"><h2>Importar extrato</h2></div>
        <p className="note">No PC, corre <code>python -m finlab site --month AAAA-MM</code>. Cria o ficheiro <code>data/site/extrato_AAAA-MM.json</code>. Escolhe-o aqui. Os registos que já tinhas e batem com o extrato deixam de contar a dobrar.</p>
        <label className="btn primary file"><Icon n="upload" s={18} /> Escolher ficheiro<input type="file" accept=".json,application/json" disabled={busy} onChange={e => e.target.files[0] && importFile(e.target.files[0])} /></label>
        {msg && <p className="note">{msg}</p>}
      </section>
      </div>
      <div className="col">
      <WidgetCard />
      <section className="card">
        <div className="ch"><h2>Conta</h2></div>
        <p className="note">{D.all.length} movimentos guardados{D.fimExtrato ? ` · extratos até ${D.fimExtrato.split('-').reverse().join('/')}` : ''}.</p>
        <div className="row-btns"><button className="btn" type="button" onClick={async () => { await supa.auth.signOut(); toast('Saíste.') }}><Icon n="out" s={18} />Terminar sessão</button></div>
      </section>
      </div>
      </div>
    </>
  )
}
