import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useData } from '../lib/store.jsx'
import { diaHoje, fmtD, isoDay } from '../lib/format.js'
import { fmtDur, hhmm, resumo, seguidos } from '../lib/sleep.js'
import { Icon, Seg, toast } from '../components/ui.jsx'
import { SleepBars, SleepForm, useMeta } from '../components/Sleep.jsx'

const QUAL = ['', 'péssimo', 'mau', 'normal', 'bom', 'ótimo']
const METAS = [420, 450, 480, 510, 540]

export default function Sleep () {
  const D = useData(); const hoje = diaHoje(); const meta = useMeta()
  const [n, setN] = useState(7)
  const [form, setForm] = useState(null)
  const r = resumo(D.sono, hoje, n, meta)
  const antes = (() => { const d = new Date(hoje + 'T12:00'); d.setDate(d.getDate() - n); const k = isoDay(d); return resumo(D.sono, k, n, meta) })()
  const dif = r.media != null && antes.media != null ? r.media - antes.media : null
  const lista = D.sono.slice().reverse().slice(0, 60)
  return (
    <>
      <header className="top"><div className="top-r1"><Link className="ibtn ghost" to="/dia" aria-label="Voltar"><Icon n="left" /></Link><h1 className="ptitle">Sono</h1><button className="ibtn" type="button" aria-label="Registar sono" onClick={() => setForm({})}><Icon n="plus" /></button></div></header>
      <section className="card">
        <Seg value={n} onChange={setN} options={[[7, '7 dias'], [30, '30 dias'], [90, '90 dias']]} />
        {!D.sono.length
          ? <p className="note">Ainda não registaste nenhuma noite. Toca em + e escreve a que horas te deitaste e acordaste.</p>
          : <>
            <div className="sl-kpis">
              <div><small>Média</small><b>{fmtDur(r.media)}</b><small>{dif == null ? `${r.dias} de ${n} dias` : dif === 0 ? 'igual ao período antes' : `${dif > 0 ? '+' : '−'}${fmtDur(Math.abs(dif))} que antes`}</small></div>
              <div><small>Na meta ({fmtDur(meta)})</small><b>{r.naMeta}/{r.dias}</b><small>noites</small></div>
              <div><small>Falta de sono</small><b>{fmtDur(r.divida)}</b><small>somado abaixo da meta</small></div>
              <div><small>Deitas-te às</small><b>{r.deitar || '—'}</b><small>{r.desvio != null ? `± ${r.desvio} min` : 'em média'}</small></div>
            </div>
            <SleepBars key={n} rows={D.sono} ate={hoje} n={n} meta={meta} />
            <p className="note">{[r.qualidade != null && `Qualidade média ${String(r.qualidade).replace('.', ',')} em 5.`, r.melhor && r.dias > 1 && `Melhor noite ${fmtDur(r.melhor.minutos)} (${fmtD(r.melhor.dia)}), pior ${fmtDur(r.pior.minutos)} (${fmtD(r.pior.dia)}).`, seguidos(D.sono, hoje) > 1 && `${seguidos(D.sono, hoje)} dias seguidos a registar.`].filter(Boolean).join(' ')}</p>
          </>}
      </section>
      <section className="card">
        <div className="ch"><h2>Meta por noite</h2></div>
        <div className="chips">{METAS.map(m => <button key={m} type="button" className="chip" aria-pressed={meta === m} onClick={() => D.setPref('sono_meta', m).catch(e => toast('Não guardei: ' + e.message))}>{fmtDur(m)}</button>)}</div>
      </section>
      {lista.length > 0 && <section className="card">
        <div className="ch"><h2>Noites</h2></div>
        <ul className="kv">{lista.map(x => (
          <li key={x.dia}><span className="bal-acc"><span>{fmtD(x.dia)}{x.deitar ? <small> · {hhmm(x.deitar)} → {hhmm(x.acordar)}</small> : ''}</span><small>{[x.qualidade && QUAL[x.qualidade], x.nota].filter(Boolean).join(' · ')}</small></span><button className="linkbtn" type="button" onClick={() => setForm(x)}><b>{fmtDur(x.minutos)}</b></button></li>
        ))}</ul>
      </section>}
      {form && <SleepForm inicial={form.dia ? form : null} onClose={() => setForm(null)} />}
    </>
  )
}
