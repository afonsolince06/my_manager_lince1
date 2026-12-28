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
      <header className="top"><div className="top-r1"><Link className="ibtn ghost" to="/dia" aria-label="Voltar"><Icon n="left" /></Link><h1 className="ptitle">Sono</h1><span /></div></header>
      <div className="cols">
      <div className="col">
      <section className="card hero lua">
        <div className="he-t"><p className="lbl">Dormes em média</p><button className="he-b" type="button" onClick={() => setForm({})}><Icon n="plus" s={18} />Registar</button></div>
        <div className="hero-n"><span className="big">{fmtDur(r.media)}</span></div>
        {!D.sono.length
          ? <p className="he-s">Ainda não registaste nenhuma noite. Toca em Registar e escreve a que horas te deitaste e acordaste.</p>
          : <>
            <p className="he-s">{dif == null ? `${r.dias} de ${n} noites registadas` : dif === 0 ? `Igual aos ${n} dias antes` : `${fmtDur(Math.abs(dif))} ${dif > 0 ? 'a mais' : 'a menos'} do que nos ${n} dias antes`}</p>
            <Seg small value={n} onChange={setN} options={[[7, '7 dias'], [30, '30 dias'], [90, '90 dias']]} />
            <SleepBars key={n} rows={D.sono} ate={hoje} n={n} meta={meta} />
          </>}
      </section>
      {D.sono.length > 0 && <>
        <div className="trio">
          <div><span>Na meta</span><b className="num">{r.naMeta} de {r.dias}</b></div>
          <div><span>Sono em falta</span><b className="num">{fmtDur(r.divida)}</b></div>
          <div><span>Deitas-te</span><b className="num">{r.deitar || '—'}</b></div>
        </div>
        <p className="note">{[r.desvio > 0 && `A hora de deitar varia ${r.desvio} min.`, r.qualidade != null && `Qualidade média ${String(r.qualidade).replace('.', ',')} em 5.`, seguidos(D.sono, hoje) > 1 && `${seguidos(D.sono, hoje)} dias seguidos a registar.`].filter(Boolean).join(' ')}</p>
      </>}
      <section className="card">
        <div className="ch"><h2>Meta por noite</h2></div>
        <div className="chips">{METAS.map(m => <button key={m} type="button" className="chip" aria-pressed={meta === m} onClick={() => D.setPref('sono_meta', m).catch(e => toast('Não guardei: ' + e.message))}>{fmtDur(m)}</button>)}</div>
      </section>
      </div>
      <div className="col">
      {lista.length > 0 && <section className="card">
        <div className="ch"><h2>Noites</h2><span className="hint">toca para corrigir</span></div>
        <ul className="noites">{lista.map(x => (
          <li key={x.dia}><button type="button" onClick={() => setForm(x)}>
            <span className="no-d"><b>{+x.dia.slice(8)}</b><small>{fmtD(x.dia).split(' ')[1]}</small></span>
            <span className="no-t"><span className="track"><i style={{ width: Math.min(100, x.minutos / 600 * 100) + '%', background: x.minutos >= meta ? 'var(--lua)' : 'color-mix(in srgb,var(--lua) 45%,var(--card))' }} /></span><small>{[x.deitar && `${hhmm(x.deitar)} às ${hhmm(x.acordar)}`, x.qualidade && QUAL[x.qualidade], x.nota].filter(Boolean).join(' · ') || 'sem horas'}</small></span>
            <b className="num">{fmtDur(x.minutos)}</b>
          </button></li>
        ))}</ul>
      </section>}
      </div>
      </div>
      {form && <SleepForm inicial={form.dia ? form : null} onClose={() => setForm(null)} />}
    </>
  )
}
