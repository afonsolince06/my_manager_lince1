import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useData } from '../lib/store.jsx'
import { diaHoje, fmtD } from '../lib/format.js'
import { META_MIN, durMin, parseDur, fmtDur, hhmm, janela, resumo, seguidos } from '../lib/sleep.js'
import { Icon, Section, Sheet, toast } from './ui.jsx'

const DS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb']
const dow = d => DS[new Date(d + 'T12:00').getDay()]
const QUAL = [[1, 'Péssimo'], [2, 'Mau'], [3, 'Normal'], [4, 'Bom'], [5, 'Ótimo']]
export const useMeta = () => { const D = useData(); return Number(D.prefs.sono_meta) || META_MIN }

// barras: uma por dia, linha tracejada na meta; tocar numa barra mostra o detalhe
export function SleepBars ({ rows, ate, n, meta }) {
  const w = janela(rows, ate, n)
  const [sel, setSel] = useState(null)
  const top = Math.max(10 * 60, meta + 60, ...w.map(x => x.r?.minutos || 0))
  const s = sel && w.find(x => x.dia === sel)
  const lbl = n <= 7 ? (d => dow(d)) : n <= 31 ? (d => (new Date(d + 'T12:00').getDay() === 1 ? fmtD(d) : '')) : (d => (+d.slice(8) === 1 ? fmtD(d) : ''))
  return (
    <div className="sl-chart">
      <p className="sl-sel" aria-live="polite">{s ? (s.r ? <><b>{fmtDur(s.r.minutos)}</b> · {dow(s.dia)}, {fmtD(s.dia)}{s.r.deitar ? ` · ${hhmm(s.r.deitar)} → ${hhmm(s.r.acordar)}` : ''}{s.r.qualidade ? ` · ${QUAL[s.r.qualidade - 1][1].toLowerCase()}` : ''}</> : <>{dow(s.dia)}, {fmtD(s.dia)} · sem registo</>) : <span className="ink3">Toca numa barra para ver o dia</span>}</p>
      <div className={'sl-plot' + (n > 31 ? ' dense' : '')}>
        <span className="sl-meta" style={{ bottom: `${(meta / top) * 100}%` }}><small>{fmtDur(meta)}</small></span>
        {w.map(x => (
          <button key={x.dia} type="button" className={'sl-b' + (x.r ? '' : ' off') + (sel === x.dia ? ' on' : '')} aria-label={`${fmtD(x.dia)}: ${x.r ? fmtDur(x.r.minutos) : 'sem registo'}`} onClick={() => setSel(v => (v === x.dia ? null : x.dia))}>
            <i style={{ height: x.r ? `${Math.max(2, (x.r.minutos / top) * 100)}%` : '2px' }} />
          </button>
        ))}
      </div>
      <div className="sl-x">{w.map(x => <span key={x.dia}>{lbl(x.dia)}</span>)}</div>
    </div>
  )
}

export function SleepForm ({ inicial, onClose }) {
  const D = useData()
  const hoje = diaHoje()
  const ultimo = D.sono[D.sono.length - 1]
  const [dia, setDia] = useState(inicial?.dia || hoje)
  const ex = D.sono.find(x => x.dia === dia)
  const base = inicial || ex
  const [modo, setModo] = useState(base && !base.deitar ? 'horas' : 'relogio')
  const [deitar, setDeitar] = useState(hhmm(base?.deitar) || hhmm(ultimo?.deitar) || '00:00')
  const [acordar, setAcordar] = useState(hhmm(base?.acordar) || hhmm(ultimo?.acordar) || '08:00')
  const [horas, setHoras] = useState(base?.minutos ? fmtDur(base.minutos) : '')
  const [qual, setQual] = useState(base?.qualidade || null)
  const [nota, setNota] = useState(base?.nota || '')
  // ao mudar de dia, se já houver registo nesse dia, mostra-o para editar
  const first = useRef(true)
  useEffect(() => {
    if (first.current) { first.current = false; return }
    if (!ex) return
    setModo(ex.deitar ? 'relogio' : 'horas'); if (ex.deitar) { setDeitar(hhmm(ex.deitar)); setAcordar(hhmm(ex.acordar)) }
    setHoras(fmtDur(ex.minutos)); setQual(ex.qualidade || null); setNota(ex.nota || '')
  }, [dia])
  const min = modo === 'relogio' ? durMin(deitar, acordar) : parseDur(horas)
  async function save () {
    if (!min || min > 20 * 60) return toast(modo === 'relogio' ? 'Vê as horas: não dá para calcular.' : 'Escreve as horas assim: 7h30, 7:30 ou 7,5.')
    if (dia > hoje) return toast('Esse dia ainda não chegou.')
    try {
      await D.saveSono({ dia, minutos: min, deitar: modo === 'relogio' ? deitar : null, acordar: modo === 'relogio' ? acordar : null, qualidade: qual, nota: nota.trim().slice(0, 200) || null })
      toast(`Guardei ${fmtDur(min)} de sono.`); onClose()
    } catch (e) { toast('Não guardei: ' + e.message) }
  }
  async function del () { try { await D.removeSono(dia); toast('Apaguei o registo.'); onClose() } catch (e) { toast('Não apaguei: ' + e.message) } }
  return (
    <Sheet title="Sono" onClose={onClose}>
      <label className="field" style={{ marginTop: 0 }}>Dia em que acordaste<input type="date" value={dia} max={hoje} onChange={e => e.target.value && setDia(e.target.value)} /></label>
      {ex && <p className="note" style={{ marginTop: 0 }}>Já registaste {fmtDur(ex.minutos)} neste dia. Se guardares, fica o valor novo.</p>}
      <div className="seg small" role="group" style={{ marginBottom: 10 }}>{[['relogio', 'Deitei e acordei'], ['horas', 'Só as horas']].map(([v, l]) => <button key={v} type="button" aria-pressed={modo === v} onClick={() => setModo(v)}>{l}</button>)}</div>
      {modo === 'relogio'
        ? <div className="row2"><label className="field">Deitei-me<input type="time" value={deitar} onChange={e => setDeitar(e.target.value)} /></label><label className="field">Acordei<input type="time" value={acordar} onChange={e => setAcordar(e.target.value)} /></label></div>
        : <label className="field">Quanto dormiste<input value={horas} onChange={e => setHoras(e.target.value)} placeholder="7h30" inputMode="decimal" autoFocus /></label>}
      <p className="sl-tot">{min ? <>Dormiste <b>{fmtDur(min)}</b></> : '—'}</p>
      <p className="note" style={{ marginTop: 0 }}>Como dormiste? (opcional)</p>
      <div className="chips">{QUAL.map(([v, l]) => <button key={v} type="button" className="chip" aria-pressed={qual === v} onClick={() => setQual(q => (q === v ? null : v))}>{l}</button>)}</div>
      <label className="field">Nota (opcional)<input value={nota} onChange={e => setNota(e.target.value)} placeholder="Acordei a meio, café tarde…" maxLength={200} /></label>
      <div className="row2">{ex && <button className="btn" type="button" onClick={del}>Apagar</button>}<button className="btn primary" type="button" onClick={save}>Guardar</button></div>
    </Sheet>
  )
}

// cartão na página Dia
export function SleepCard () {
  const D = useData(); const hoje = diaHoje(); const meta = useMeta()
  const [form, setForm] = useState(false)
  const r = D.sono.find(x => x.dia === hoje)
  const sem = resumo(D.sono, hoje, 7, meta)
  const seq = seguidos(D.sono, hoje)
  return (
    <Section id="sono" title="Sono" right={sem.media != null ? `média 7 dias ${fmtDur(sem.media)}` : ''}>
      {r
        ? <div className="sl-today"><span className="sl-big">{fmtDur(r.minutos)}</span><span><small>esta noite{r.deitar ? ` · ${hhmm(r.deitar)} → ${hhmm(r.acordar)}` : ''}</small><small>{r.minutos >= meta ? 'Na meta' : `Faltaram ${fmtDur(meta - r.minutos)} para a meta`}{seq > 1 ? ` · ${seq} dias seguidos a registar` : ''}</small></span><button className="ibtn" type="button" aria-label="Editar sono de hoje" onClick={() => setForm(true)}><Icon n="edit" s={18} /></button></div>
        : <button className="btn primary" type="button" style={{ width: '100%' }} onClick={() => setForm(true)}><Icon n="moon" s={18} /> Quanto dormiste esta noite?</button>}
      {D.sono.length > 0 && <SleepBars rows={D.sono} ate={hoje} n={7} meta={meta} />}
      <Link className="linkbtn" to="/sono">Ver histórico e médias</Link>
      {form && <SleepForm inicial={r} onClose={() => setForm(false)} />}
    </Section>
  )
}
