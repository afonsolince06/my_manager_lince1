import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useData, ls } from '../lib/store.jsx'
import { summary, people, efeito, escondido, juntarPares } from '../lib/model.js'
import { cat, catName } from '../lib/categories.js'
import { eur, eurS, fmtD, today, monthOf, MES } from '../lib/format.js'
import { Section, Money, Icon, Avatar, CatTile, Seg } from '../components/ui.jsx'
import { TxList } from '../components/Tx.jsx'
import DayBars from '../components/DayBars.jsx'
import MonthBars from '../components/MonthBars.jsx'
import { porMes, previsao } from '../lib/dias.js'
import TopBar from '../components/TopBar.jsx'
import Balance, { Acertos } from '../components/Balance.jsx'
import { acertosPendentes, alertaFimMes } from '../lib/balance.js'
import Budgets from '../components/Budgets.jsx'
import { budgetsSemDuplicar } from '../lib/hub.js'

const daysInM = m => { const [y, mm] = m.split('-').map(Number); return new Date(y, mm, 0).getDate() }
// gasto acumulado do mês contra o ritmo do orçamento (ou contra o mês anterior)
function SpendChart ({ R, prev, month, budgets, lastDay, prevName }) {
  const n = daysInM(month); const W = 320, H = 120
  const acc = (rows, upto) => { const by = Array(n + 1).fill(0); for (const r of rows) if (r.fluxo2 === 'gasto' && r.estado !== 'no extrato') { const d = +r.data.slice(8, 10); if (d <= n) by[d] -= efeito(r) } const out = []; let s = 0; for (let d = 1; d <= upto; d++) { s += by[d]; out.push([d, s]) } return out }
  const cur = acc(R, +lastDay.slice(8, 10))
  const bs = budgetsSemDuplicar(budgets, month); const lim = bs.reduce((s, b) => s + b.limite_c, 0)
  const ref = lim ? [[1, lim / n], [n, lim]] : acc(prev, n)
  const max = Math.max(1, ...cur.map(p => p[1]), ...ref.map(p => p[1]))
  const xy = ([d, v]) => [((d - 1) / (n - 1)) * W, H - 4 - v / max * (H - 12)]
  const path = ps => ps.map((p, i) => (i ? 'L' : 'M') + xy(p).map(v => v.toFixed(1)).join(' ')).join(' ')
  if (cur.length < 2) return <p className="db-r"><span>Precisa de pelo menos dois dias.</span></p>
  const fim = cur[cur.length - 1]; const refHoje = lim ? lim / n * fim[0] : (ref[fim[0] - 1]?.[1] || 0)
  const acima = fim[1] - refHoje
  return (
    <div className="ritmo">
      <p className="db-r"><span>{acima > 0 ? 'Acima' : 'Abaixo'} {lim ? 'do ritmo do orçamento' : 'de ' + prevName + ' no mesmo dia'}</span><b className="num">{eur(Math.abs(Math.round(acima)))}</b></p>
      <svg className="lchart" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" role="img" aria-label={`Gasto acumulado ${eur(fim[1])}, referência ${eur(Math.round(refHoje))}`}>
        <path d={path(ref)} fill="none" stroke="currentColor" strokeOpacity=".55" strokeWidth="1.6" strokeDasharray="4 4" vectorEffect="non-scaling-stroke" />
        <path d={`${path(cur)} L${xy(fim)[0]} ${H} L0 ${H} Z`} fill="currentColor" fillOpacity=".1" />
        <path d={path(cur)} fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
      </svg>
      <div className="lc-leg"><span><i />Gasto acumulado</span><span><i className="dash" />{lim ? `Orçamento (${eur(Math.round(refHoje))} até hoje)` : `${prevName} (${eur(refHoje)})`}</span></div>
    </div>
  )
}

export default function MoneyPage () {
  const D = useData(); const nav = useNavigate()
  const R = D.doMes.filter(r => r.estado !== 'no extrato')
  const S = summary(R)
  const lastDay = D.month === monthOf(today()) ? today() : R.reduce((m, r) => (r.data > m ? r.data : m), D.month + '-01')
  const days = Math.max(1, +lastDay.slice(8, 10))
  const porConfirmar = D.all.filter(r => r.estado === 'por confirmar')
  const ppl = people(R).slice(0, 5)
  const [verApostas, setVerApostas] = useState(() => ls.get('barsApostas', false))
  const togApostas = () => setVerApostas(v => { ls.set('barsApostas', !v); return !v })
  const apostasR = R.filter(r => r.fluxo2 === 'apostas')
  const perdaAp = verApostas && S.apostas < 0 ? -S.apostas : 0
  const bars = perdaAp ? [...S.cats, { id: 'Apostas & Jogo', v: perdaAp, R: apostasR, aposta: true }].sort((a, b) => b.v - a.v) : S.cats
  const totBars = S.gasto + perdaAp
  const max = bars[0]?.v || 1
  // comparação com o mês anterior: no mês atual compara o mesmo período (dia 1 até hoje)
  const cutDay = D.month === monthOf(today()) ? today().slice(8, 10) : '31'
  const prevBy = {}
  for (const r of D.mesAnterior) if (r.fluxo2 === 'gasto' && r.estado !== 'no extrato' && r.data.slice(8, 10) <= cutDay) prevBy[r.categoria] = (prevBy[r.categoria] || 0) - efeito(r)
  const prevName = MES[+D.mesAnteriorK.slice(5, 7) - 1]
  const prevTot = Object.values(prevBy).reduce((a, b) => a + b, 0)
  const temPrev = D.mesAnterior.length > 0
  const amigosNet = people(R).reduce((s, p) => s + p.rec - p.env, 0)
  const [graf, setGraf] = useState(() => ls.get('graf', 'dia'))
  const [dia, setDia] = useState('')
  const selDia = dia.startsWith(D.month) ? dia : ''
  const ultimos = useMemo(() => { const V = D.doMes.filter(r => r.estado !== 'no extrato' && !escondido(r, { conta: D.conta })); return (D.conta ? V : juntarPares(V, D.all)).slice(0, 6) }, [D.doMes, D.all, D.conta])
  const difPrev = S.gasto - prevTot
  const meses = useMemo(() => porMes(D.all.filter(D.naConta), D.months.slice(0, 12)).slice(-6), [D.all, D.months, D.conta])
  const cheios = meses.filter(x => x.m !== monthOf(today()) && x.v > 0) // a média só com meses acabados
  const media = cheios.length ? Math.round(cheios.reduce((s, x) => s + x.v, 0) / cheios.length) : 0
  const prev = previsao(R, D.month, today())
  const sald = D.saldos.filter(s => s.inicio.slice(0, 7) === D.month && (!D.conta || s.conta === D.conta))
  return (
    <>
      <TopBar />
      <div className="cols">
      <div className="col">
      <section className="card hero">
        <div className="he-t"><p className="lbl">Gastaste</p><Link className="he-b" to="/assistente"><Icon n="plus" s={18} />Registar</Link></div>
        <div className="hero-n"><Money c={S.gasto} big /></div>
        <p className="he-s">{S.gasto ? <>{eur(Math.round(S.gasto / days))} por dia{temPrev && <> · {eur(Math.abs(difPrev))} {difPrev > 0 ? 'a mais' : 'a menos'} do que {cutDay === '31' ? 'em ' + prevName : `de 1 a ${+cutDay} de ${prevName}`}</>}</> : 'Ainda sem gastos neste mês.'}</p>
        {S.gasto > 0 && <>
          <Seg small value={graf} onChange={v => { setGraf(v); ls.set('graf', v) }} options={[['dia', 'Por dia'], ['ritmo', 'Acumulado']]} />
          {graf === 'dia'
            ? <DayBars rows={R} month={D.month} sel={selDia} onPick={setDia} height={104} />
            : <SpendChart R={R} prev={D.mesAnterior} month={D.month} budgets={D.orcamentos} lastDay={lastDay} prevName={prevName} />}
          {graf === 'dia' && selDia && <Link className="he-l" to={'/movimentos?d=' + selDia}>Ver os movimentos de {fmtD(selDia)}<Icon n="right" s={16} /></Link>}
        </>}
      </section>
      {prev && (
        <section className="card prev">
          <span className="ctile" style={{ '--c': 'var(--accent)', width: 40, height: 40 }}><Icon n="chart" /></span>
          <p><b>A este ritmo gastas {eur(prev.total)} até ao fim do mês</b><small>{eur(prev.ritmo)} por dia, sem contar subscrições{media > 0 && ` · ${prev.total > media ? 'acima' : 'abaixo'} da tua média (${eur(media)})`}</small></p>
        </section>
      )}
      <div className="trio">
        <Link to="/movimentos?f=receitas"><span>Entrou</span><b className="num">{eur(S.entrou)}</b></Link>
        <Link to="/movimentos?f=apostas"><span>Apostas</span><b className={'num ' + (S.apostas > 0 ? 'pos' : S.apostas < 0 ? 'neg' : '')}>{eurS(S.apostas)}</b></Link>
        <Link to="/amigos"><span>Amigos</span><b className={'num ' + (amigosNet > 0 ? 'pos' : '')}>{eurS(amigosNet)}</b></Link>
      </div>

      {alertaFimMes(acertosPendentes(D.reais), today()) && (
        <section className="card alerta-fim">
          <p className="lbl">⚠️ Fim do mês: acertos por rever</p>
          <p className="note" style={{ marginTop: 4 }}>Nestes dias o saldo do banco não bateu com o que registaste. Manda-me os extratos do Santander e do Revolut e eu confirmo tudo com os teus registos.</p>
          <Acertos titulo={false} />
        </section>
      )}

      {(porConfirmar.length > 0 || D.inboxWait.length > 0) && (
        <Section id="confirmar" title="Por confirmar" right={porConfirmar.length + D.inboxWait.length}>
          {D.inboxWait.map(w => <p key={w.id} className="wait">«{w.texto}» chegou do atalho sem valor. <Link to={'/assistente?inbox=' + w.id}>Completar</Link></p>)}
          <TxList rows={porConfirmar} grouped={false} />
          <p className="note">Vieram do atalho do iPhone. Toca para confirmar ou corrigir.</p>
        </Section>
      )}

      <section className="card">
        <div className="ch"><h2>Últimos movimentos</h2><Link className="lk" to="/movimentos">Ver todos</Link></div>
        <TxList rows={ultimos} empty="Ainda sem movimentos neste mês." />
      </section>

      <Section id="cats" title="Para onde foi o dinheiro" right={bars.length ? eur(totBars) : ''}>
        <div className="chips"><button type="button" className="chip" aria-pressed={verApostas} onClick={togApostas}>{verApostas ? '✓ ' : ''}Mostrar apostas</button></div>
        {!bars.length && <p className="empty">Sem gastos neste mês.</p>}
        <ul className="bars cats">
          {bars.map(c => (
            <li key={c.id}>
              <button type="button" onClick={() => nav(c.aposta ? '/movimentos?f=apostas' : '/categoria/' + encodeURIComponent(c.id))}>
                <CatTile id={c.id} size={38} />
                <span className="b-t"><span className="b-n">{c.aposta ? 'Apostas (perdeste)' : catName(c.id)}</span><span className="b-v num">{eur(c.v)}</span></span>
                <span className="track"><i style={{ width: Math.max(2, c.v / max * 100) + '%', background: cat(c.id).cor }} /></span>
                <span className="b-s">{Math.round(c.v / (totBars || 1) * 100)}% · {c.R.length} {c.R.length === 1 ? 'movimento' : 'movimentos'}{c.aposta && S.apostasAmigosN ? ` · inclui ${eurS(S.apostasAmigos)} de amigos` : ''}{!c.aposta && temPrev && (c.v === (prevBy[c.id] || 0) ? ` · igual a ${prevName}` : <> · <span className={'cmp ' + (c.v - (prevBy[c.id] || 0) > 0 ? 'neg' : 'pos')}>{c.v - (prevBy[c.id] || 0) > 0 ? '▲' : '▼'} {eur(Math.abs(c.v - (prevBy[c.id] || 0)))}</span> vs {prevName}</>)}</span>
              </button>
            </li>
          ))}
        </ul>
        {!perdaAp && <p className="note">Não conta apostas, poupança nem dinheiro entre amigos sem categoria.</p>}
        {verApostas && S.apostas >= 0 && apostasR.length > 0 && <p className="note">Nas apostas deste mês estás a ganhar {eur(S.apostas)}, por isso não há perda para mostrar.</p>}
        {perdaAp > 0 && <p className="note">Com as apostas, saíram {eur(totBars)} este mês. O "Gastaste" lá em cima continua sem apostas.</p>}
      </Section>

      <Budgets />
      </div>

      <div className="col">
      {meses.length > 1 && (
        <Section id="meses" title="Mês a mês" right={media ? 'média ' + eur(media) : ''}>
          <MonthBars meses={meses} sel={D.month} onPick={D.setMonth} />
        </Section>
      )}
      <Balance />

      {sald.length > 0 && (
        <Section id="saldo" title="Como mudou o teu saldo">
          {sald.map(s => {
            const rows = D.all.filter(r => r.origem === 'extrato' && r.conta === s.conta && r.data >= s.inicio && r.data <= s.fim)
            const by = {}
            for (const r of rows) { const k = r.fluxo2 === 'gasto' ? 'Gastos' : r.fluxo2 === 'apostas' ? 'Apostas' : r.fluxo2 === 'amigos' ? 'Amigos' : r.fluxo2 === 'interno' ? 'Poupança e entre contas' : r.fluxo2 === 'receitas' ? 'Entradas (mesada, etc.)' : 'Outros'; by[k] = (by[k] || 0) + r.valor_c }
            const d = s.fecho_c - s.abertura_c
            return (
              <div className="acct" key={s.conta}>
                <h3>{s.conta}</h3>
                <p className="flow num">{eur(s.abertura_c)} <span className="arrow">→</span> <b>{eur(s.fecho_c)}</b> <span className={'delta ' + (d > 0 ? 'pos' : d < 0 ? 'neg' : '')}>{eurS(d)}</span></p>
                <p className="note">De {fmtD(s.inicio)} a {fmtD(s.fim)}.</p>
                <ul className="kv">{Object.entries(by).filter(([, v]) => v).sort((a, b) => b[1] - a[1]).map(([k, v]) => <li key={k}><span>{k}</span><b className={'num ' + (v > 0 ? 'pos' : '')}>{eurS(v)}</b></li>)}</ul>
                {Object.values(by).reduce((a, b) => a + b, 0) === d && <p className="ok">✓ Bate certo com o extrato</p>}
              </div>
            )
          })}
        </Section>
      )}

      {ppl.length > 0 && (
        <Section id="ppl" title="Amigos" right={<Link to="/amigos">ver todos</Link>}>
          <ul className="plist">{ppl.map(p => { const net = p.rec - p.env; return <li key={p.nome}><Link to={'/amigos/' + encodeURIComponent(p.nome)}><Avatar name={p.nome} /><span className="p-t"><span>{p.nome}</span><small>{[p.env && 'enviaste ' + eur(p.env), p.rec && 'recebeste ' + eur(p.rec)].filter(Boolean).join(' · ')}</small></span><b className={'num ' + (net > 0 ? 'pos' : '')}>{eurS(net)}</b></Link></li> })}</ul>
        </Section>
      )}
      </div>
      </div>
    </>
  )
}
