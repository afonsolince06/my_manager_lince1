import { useMemo, useRef, useState } from 'react'
import { useData } from '../lib/store.jsx'
import { accountSeries, balanceContas, lastCheck, parseSaldo, totalSeries, acertosPendentes, contaNoSaldo, somaContas, revolutComPoupanca } from '../lib/balance.js'
import { DINHEIRO } from '../lib/model.js'
import { isPoupanca } from '../lib/parser.js'
import { eur, eurS, fmtD, today } from '../lib/format.js'
import { Section, Sheet, Money, toast } from './ui.jsx'

const W = 320, H = 130, PAD = 8
const lastDayOf = m => { const [y, mm] = m.split('-').map(Number); return `${m}-${String(new Date(y, mm, 0).getDate()).padStart(2, '0')}` }
const desde = q => { const h = (Date.now() - new Date(q)) / 36e5; return h < 1 ? 'há pouco' : h < 24 ? `há ${Math.round(h)} h` : `há ${Math.round(h / 24)} dias` }

export default function Balance () {
  const D = useData()
  const [edit, setEdit] = useState(null) // contas a mostrar em "Quanto tens agora?"
  const [sel, setSel] = useState(null)
  const box = useRef(null)
  const comSaldo = balanceContas(D.all, D.saldos, D.reais)
  const contas = [...new Set([...comSaldo, ...D.contas, ...(D.conta ? [D.conta] : [])])] // ex.: Dinheiro, antes de escreveres quanto tens
  const vis = D.conta ? contas.filter(c => c === D.conta) : contas.filter(contaNoSaldo)
  const poup = contas.filter(isPoupanca)
  const from = D.month + '-01'
  const end = lastDayOf(D.month); const t = today()
  const to = end < t ? end : t
  const per = useMemo(() => Object.fromEntries(contas.map(c => [c, from <= to ? accountSeries(D.all, D.saldos, D.reais, c, from, to) : null])), [D.all, D.saldos, D.reais, D.month, contas.join()])
  const S = useMemo(() => totalSeries(vis.map(c => per[c])), [per, vis.join()])
  if (from > to) return null

  const vals = S.map(p => p.v)
  const lo = Math.min(...vals), hi = Math.max(...vals), span = hi - lo || 1
  const x = i => PAD + (S.length < 2 ? (W - 2 * PAD) / 2 : i * (W - 2 * PAD) / (S.length - 1))
  const y = v => PAD + (1 - (v - lo) / span) * (H - 2 * PAD)
  const firstEst = S.findIndex(p => p.estimado)
  const solid = S.slice(0, firstEst < 0 ? S.length : Math.max(1, firstEst + 1))
  const path = arr => arr.map((p, i) => `${i ? 'L' : 'M'}${x(S.indexOf(p)).toFixed(1)},${y(p.v).toFixed(1)}`).join('')
  const est = firstEst >= 0 ? S.slice(Math.max(0, firstEst)) : []
  const i = sel ?? S.length - 1
  const cur = S[i]
  const delta = cur && S.length ? cur.v - S[0].v : 0

  function scrub (e) {
    if (!box.current || !S.length) return
    const r = box.current.getBoundingClientRect()
    const f = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width))
    setSel(Math.round(f * (S.length - 1)))
  }
  const title = vis.length === 1 ? 'Saldo ' + vis[0] : 'Saldo das contas'

  return (
    <Section id="saldo-graf" title={title} right={S.length ? eur(S[S.length - 1].v) : ''}>
      {!S.length && <p className="note">Ainda não sei o saldo destas contas. Escreve quanto tens agora e eu faço as contas para trás e para a frente com os movimentos.</p>}
      {S.length > 0 && (
        <>
          <div className="bal-top">
            <div><span className="lbl">{sel == null ? (cur.d === t ? 'Hoje' : fmtD(cur.d)) : fmtD(cur.d)}</span><div className="bal-n"><Money c={cur.v} big /></div></div>
            <span className={'delta ' + (delta > 0 ? 'pos' : delta < 0 ? 'neg' : '')}>{eurS(delta)} <small>desde dia 1</small></span>
          </div>
          <div className="bal-chart" ref={box} onPointerDown={scrub} onPointerMove={e => (e.pointerType === 'mouse' || e.buttons || e.pressure) && scrub(e)} onPointerLeave={() => setSel(null)} onPointerUp={e => e.pointerType !== 'mouse' && setTimeout(() => setSel(null), 1500)}>
            <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-label={`${title}: de ${eur(S[0].v)} a ${eur(S[S.length - 1].v)}`}>
              <defs><linearGradient id="balg" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="var(--accent)" stopOpacity=".28" /><stop offset="1" stopColor="var(--accent)" stopOpacity="0" /></linearGradient></defs>
              <path d={path(solid) + `L${x(S.indexOf(solid[solid.length - 1]))},${H}L${x(0)},${H}Z`} fill="url(#balg)" />
              <path d={path(solid)} fill="none" stroke="var(--accent)" strokeWidth="2.2" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
              {est.length > 1 && <path d={path(est)} fill="none" stroke="var(--accent)" strokeWidth="2" strokeDasharray="4 4" vectorEffect="non-scaling-stroke" opacity=".7" />}
              {sel != null && <line x1={x(i)} x2={x(i)} y1="0" y2={H} stroke="var(--ink-3)" strokeWidth="1" vectorEffect="non-scaling-stroke" />}
            </svg>
            {S.map((p, k) => p.ancora === 'tu' || (vis.length > 1 && vis.some(c => per[c]?.[k]?.ancora === 'tu')) ? <i key={k} className="bal-mark" style={{ left: x(k) / W * 100 + '%', top: y(p.v) / H * 100 + '%' }} title="saldo que escreveste" /> : null)}
            <i className="bal-dot" style={{ left: x(i) / W * 100 + '%', top: y(cur.v) / H * 100 + '%' }} />
          </div>
          <div className="bal-ax"><span>{fmtD(S[0].d)}</span><span>arrasta o dedo no gráfico</span><span>{fmtD(S[S.length - 1].d)}</span></div>
          {firstEst >= 0 && <p className="note">A tracejado é uma estimativa feita com os teus registos. Fica certa quando escreveres o saldo ou importares o extrato.</p>}
          {vis.includes('Revolut') && revolutComPoupanca(D.saldos, D.reais, S[0].d) && <p className="note">No início deste período o Revolut ainda inclui a poupança, porque o extrato junta as duas.</p>}
        </>
      )}
      <ul className="kv">
        {vis.map(c => { const s = per[c]; const p = s?.[sel != null ? i : s.length - 1]; const chk = lastCheck(D.all, D.saldos, D.reais, c); return (
          <li key={c}><span className="bal-acc"><span>{c}</span>{chk && <small>escreveste o saldo {desde(chk.last.quando)}{chk.diff ? ` · ${eurS(chk.diff)} por registar` : ''}</small>}{!s && <small>toca em “Atualizar saldo” e escreve quanto lá tens</small>}</span><b className="num">{!p ? '—' : p.incluida ? 'incluída no Revolut' : eur(p.v)}</b></li>
        ) })}
      </ul>
      {!D.conta && (
        <div className="aparte">
          <p className="lbl">À parte, não conta no saldo</p>
          <div className="aparte-g">
            {poup.length > 0 && <Aparte titulo="Poupanças totais" contas={poup} per={per} i={sel ?? undefined} onEdit={setEdit} />}
            <Aparte titulo={DINHEIRO} contas={[DINHEIRO]} per={per} i={sel ?? undefined} onEdit={setEdit} />
          </div>
        </div>
      )}
      <Acertos />
      <button className="btn primary" type="button" style={{ width: '100%', marginTop: 12 }} onClick={() => setEdit(contas)}>Atualizar saldo</button>
      {edit && <SaldoSheet contas={edit} per={per} onClose={() => setEdit(null)} />}
    </Section>
  )
}

// total que fica fora do saldo (poupanças, dinheiro vivo). Tocar abre a folha para escrever quanto lá está
function Aparte ({ titulo, contas, per, i, onEdit }) {
  const serie = contas.map(c => per[c]).find(Boolean)
  const { v, faltam, incluidas } = somaContas(per, contas, i ?? (serie ? serie.length - 1 : 0))
  const curto = c => c.replace('Poupança ', '')
  return (
    <button type="button" className="aparte-c" onClick={() => onEdit(contas)}>
      <span>{titulo}</span>
      <b className="num">{v == null ? '—' : eur(v)}</b>
      {contas.length > 1 && v != null && contas.filter(c => !faltam.includes(c) && !incluidas.includes(c)).map(c => <small key={c}>{curto(c)} {eur(per[c][i ?? per[c].length - 1].v)}</small>)}
      {incluidas.map(c => <small key={c}>{curto(c)}: incluída no saldo do Revolut</small>)}
      {faltam.length > 0 && <small>{v == null && !incluidas.length ? 'toca e escreve quanto tens' : `falta ${faltam.map(curto).join(' e ')}`}</small>}
    </button>
  )
}

function SaldoSheet ({ contas, per, onClose }) {
  const D = useData()
  const [v, setV] = useState({})
  const [busy, setBusy] = useState(false)
  async function save () {
    const ch = Object.entries(v).filter(([, s]) => String(s).trim() !== '')
    const bad = ch.filter(([, s]) => parseSaldo(s) == null)
    if (bad.length) return toast('Não percebi o valor de ' + bad.map(b => b[0]).join(', ') + '.')
    if (!ch.length) return onClose()
    setBusy(true)
    try {
      const dif = []
      for (const [c, s] of ch) {
        const ult = per[c]?.[per[c].length - 1]
        const est = ult && ult.d === today() ? ult.v : null // só compara com a estimativa de hoje
        const val = parseSaldo(s)
        await D.addSaldo(c, val, est)
        if (est != null && val !== est) dif.push(`${c} ${eurS(val - est)}`)
      }
      toast(dif.length ? `Guardado. Diferença ${dif.join(', ')}: fica para rever no fim do mês.` : (ch.length === 1 ? 'Saldo guardado, bate certo.' : 'Saldos guardados, batem certo.'))
      onClose()
    } catch (e) { toast('Não guardei: ' + e.message) }
    setBusy(false)
  }
  return (
    <Sheet title="Quanto tens agora?" onClose={onClose}>
      <p className="note" style={{ marginTop: 0 }}>Abre a app do banco e escreve o saldo de cada conta. Deixa em branco as que não queres mudar.</p>
      {contas.map(c => { const s = per[c]; const est = s?.[s.length - 1]?.v; return (
        <label className="field" key={c}>{c}{est != null && <small> · pelas minhas contas: {eur(est)}</small>}
          <input inputMode="decimal" placeholder={est != null ? (est / 100).toFixed(2).replace('.', ',') : '0,00'} value={v[c] || ''} onChange={e => setV(o => ({ ...o, [c]: e.target.value }))} />
        </label>
      ) })}
      <button className="btn primary" type="button" disabled={busy} style={{ width: '100%' }} onClick={save}>Guardar</button>
    </Sheet>
  )
}

// diferenças entre o saldo que escreveste e as minhas contas, guardadas com o dia, para rever no fim do mês
export function Acertos ({ titulo = true }) {
  const D = useData()
  const pend = acertosPendentes(D.reais)
  if (!pend.length) return null
  async function visto (id) { try { await D.marcarRevisto(id) } catch (e) { toast('Não marquei: ' + e.message) } }
  return (
    <div className="acertos">
      {titulo && <p className="lbl">Para rever no fim do mês</p>}
      <ul className="kv">
        {pend.map(p => (
          <li key={p.id}>
            <span className="bal-acc"><span>{fmtD(p.dia)} · {p.conta}</span><small>escreveste {eur(p.valor_c)}, as contas davam {eur(p.estimado_c)}</small></span>
            <span><b className={'num ' + (p.diff > 0 ? 'pos' : 'neg')}>{eurS(p.diff)}</b><button type="button" className="chip" onClick={() => visto(p.id)}>Já vi</button></span>
          </li>
        ))}
      </ul>
      <p className="note">{pend.some(p => p.diff < 0) ? 'A menos: falta registar alguma saída. ' : ''}{pend.some(p => p.diff > 0) ? 'A mais: falta registar alguma entrada (ou uma saída ficou registada a mais). ' : ''}No fim do mês confirmo com os extratos.</p>
    </div>
  )
}
