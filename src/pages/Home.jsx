import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useData, ls } from '../lib/store.jsx'
import { summary, people, efeito } from '../lib/model.js'
import { cat, catName } from '../lib/categories.js'
import { eur, eurS, fmtD, today, monthOf } from '../lib/format.js'
import { Section, Money, Icon, Avatar } from '../components/ui.jsx'
import { TxList } from '../components/Tx.jsx'
import TopBar from '../components/TopBar.jsx'
import Balance, { Acertos } from '../components/Balance.jsx'
import { acertosPendentes, alertaFimMes } from '../lib/balance.js'
import Budgets from '../components/Budgets.jsx'
import { MES } from '../lib/format.js'

export default function Home () {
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
  const sald = D.saldos.filter(s => s.inicio.slice(0, 7) === D.month && (!D.conta || s.conta === D.conta))
  return (
    <>
      <TopBar />
      <section className="card hero">
        <p className="lbl">Gastaste</p>
        <div className="hero-n"><Money c={S.gasto} big /></div>
        <p className="note">{S.gasto ? `Cerca de ${eur(Math.round(S.gasto / days))} por dia. Não conta apostas, poupança nem dinheiro entre amigos sem categoria.` : 'Ainda sem gastos neste mês.'}</p>
        <div className="trio">
          <Link to="/movimentos?f=receitas"><span>Entrou</span><b className="num">{eur(S.entrou)}</b></Link>
          <Link to="/movimentos?f=apostas"><span>Apostas</span><b className={'num ' + (S.apostas > 0 ? 'pos' : S.apostas < 0 ? 'neg' : '')}>{eurS(S.apostas)}</b></Link>
          <Link to="/amigos"><span>Amigos</span><b className={'num ' + (amigosNet > 0 ? 'pos' : '')}>{eurS(amigosNet)}</b></Link>
        </div>
      </section>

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

      <Section id="cats" title="Para onde foi o dinheiro" right={bars.length ? eur(totBars) : ''}>
        <div className="chips"><button type="button" className="chip" aria-pressed={verApostas} onClick={togApostas}>{verApostas ? '✓ ' : ''}Mostrar apostas</button></div>
        {!bars.length && <p className="empty">Sem gastos neste mês.</p>}
        <ul className="bars">
          {bars.map(c => (
            <li key={c.id}>
              <button type="button" onClick={() => nav(c.aposta ? '/movimentos?f=apostas' : '/categoria/' + encodeURIComponent(c.id))}>
                <span className="b-t"><span className="b-n">{c.aposta ? 'Apostas (perdeste)' : catName(c.id)}</span><span className="b-v num">{eur(c.v)}</span><Icon n="chev" s={16} /></span>
                <span className="track"><i style={{ width: Math.max(2, c.v / max * 100) + '%', background: cat(c.id).cor }} /></span>
                <span className="b-s">{Math.round(c.v / (totBars || 1) * 100)}% · {c.R.length} {c.R.length === 1 ? 'movimento' : 'movimentos'}{c.aposta && S.apostasAmigosN ? ` · inclui ${eurS(S.apostasAmigos)} de amigos` : ''}{!c.aposta && temPrev && <> · <span className={'cmp ' + (c.v - (prevBy[c.id] || 0) > 0 ? 'neg' : 'pos')}>{c.v - (prevBy[c.id] || 0) > 0 ? '▲' : '▼'} {eur(Math.abs(c.v - (prevBy[c.id] || 0)))}</span> vs {prevName}</>}</span>
              </button>
            </li>
          ))}
        </ul>
        {verApostas && S.apostas >= 0 && apostasR.length > 0 && <p className="note">Nas apostas deste mês estás a ganhar {eur(S.apostas)}, por isso não há perda para mostrar.</p>}
        {temPrev && bars.length > 0 && <p className="note">Comparado com {cutDay === '31' ? 'o mês todo de ' + prevName : `1 a ${+cutDay} de ${prevName}`}: {S.gasto - prevTot > 0 ? 'gastaste mais ' : 'gastaste menos '}{eur(Math.abs(S.gasto - prevTot))} no total.</p>}
        {perdaAp > 0 && <p className="note">Com as apostas, saíram {eur(totBars)} este mês. O "Gastaste" lá em cima continua sem apostas.</p>}
      </Section>

      <Budgets />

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

      <Section id="ult" title="Últimos movimentos" right={<Link to="/movimentos">ver todos</Link>}>
        <TxList rows={R.filter(r => r.fluxo2 !== 'interno').slice(0, 8)} />
      </Section>
    </>
  )
}
