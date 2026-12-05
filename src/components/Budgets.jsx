import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useData } from '../lib/store.jsx'
import { events, score, monthStatus, budgetName, PTS } from '../lib/game.js'
import { SPEND_CATS, cat, catName } from '../lib/categories.js'
import { eur, eurS, fmtD, today, monthOf, cents } from '../lib/format.js'
import { Section, Sheet, toast } from './ui.jsx'

export default function Budgets () {
  const D = useData(); const nav = useNavigate()
  const [edit, setEdit] = useState(false)
  const [hist, setHist] = useState(false)
  const t = today()
  // o jogo usa todas as contas, mesmo com um filtro de conta ligado
  const all = useMemo(() => D.all.filter(r => r.estado !== 'no extrato'), [D.all])
  const B = D.orcamentos
  const ev = useMemo(() => events(all, B, t), [all, B, t])
  const S = score(ev)
  const m = D.month
  const isNow = m === monthOf(t)
  const rows = B.filter(b => b.desde <= m || isNow).map(b => ({ b, s: monthStatus(all, b, m, t) }))
  const emJogo = rows.length ? rows.filter(x => x.s.gasto <= x.s.limite).length : 0

  return (
    <Section id="orc" title="Orçamentos" right={B.length ? `${S.pontos} pts` : ''}>
      {!B.length && <>
        <p className="note" style={{ marginTop: 0 }}>Define quanto queres gastar por mês em cada categoria. Cada semana dentro do limite dá +{PTS.semana} ponto e cada semana acima tira {Math.abs(PTS.semanaFalha)}. No fim do mês, cumprir dá +{PTS.mes}, e se gastares menos de 80 % do limite ganhas mais +{PTS.mesFolga}. Um mês com todos os orçamentos cumpridos dá +{PTS.perfeito}.</p>
        <button className="btn primary" type="button" style={{ width: '100%', marginTop: 12 }} onClick={() => setEdit(true)}>Definir orçamentos</button>
      </>}
      {B.length > 0 && <>
        <button type="button" className="game" onClick={() => setHist(true)}>
          <span className="g-lvl">{S.nivel}</span>
          <span className="g-t"><b>{S.nome}</b><small>{S.pontos} pontos · faltam {Math.max(0, S.base + S.need - Math.max(0, S.pontos))} para o nível {S.nivel + 1}</small><span className="track"><i style={{ width: S.prog * 100 + '%' }} /></span></span>
          {S.seq > 0 && <span className="g-seq" title="semanas seguidas dentro do orçamento">🔥 {S.seq}</span>}
        </button>
        <ul className="bars budg">
          {rows.map(({ b, s }) => {
            const pct = s.gasto / s.limite, over = s.gasto > s.limite, behind = !over && s.gasto > s.ritmo
            const col = over ? 'var(--neg)' : behind ? 'var(--warn)' : 'var(--pos)'
            return (
              <li key={b.id}><button type="button" onClick={() => nav('/categoria/' + encodeURIComponent(b.categoria))}>
                <span className="b-t"><span className="b-n"><span className="dot" style={{ background: cat(b.categoria).cor }} /> {budgetName(b, catName)}</span><span className="b-v num">{eur(s.gasto)} <small>/ {eur(s.limite)}</small></span></span>
                <span className="track"><i style={{ width: Math.min(100, Math.max(2, pct * 100)) + '%', background: col }} />{!s.fechado && <em style={{ left: Math.min(100, s.ritmo / s.limite * 100) + '%' }} title="onde devias estar hoje" />}</span>
                <span className="b-s" style={{ color: col }}>{over ? `Passaste ${eur(-s.falta)} do limite` : s.fechado ? `Cumpriste, sobraram ${eur(s.falta)}` : behind ? `${eur(-s.folgaRitmo)} acima do ritmo · ainda tens ${eur(s.falta)}` : `No ritmo · ainda tens ${eur(s.falta)}`}</span>
              </button></li>
            )
          })}
        </ul>
        {isNow && rows.length > 0 && <p className="note">{emJogo === rows.length ? `Estás dentro em todos. Se acabares o mês assim, ganhas ${rows.length * PTS.mes + PTS.perfeito} pontos.` : `Estás dentro em ${emJogo} de ${rows.length}.`} A marca na barra mostra onde devias estar hoje.</p>}
        <button className="btn" type="button" style={{ width: '100%', marginTop: 12 }} onClick={() => setEdit(true)}>Editar orçamentos</button>
      </>}
      {edit && <BudgetSheet onClose={() => setEdit(false)} />}
      {hist && <Sheet title="Os teus pontos" onClose={() => setHist(false)}>
        <p className="note" style={{ marginTop: 0 }}>Nível {S.nivel}, {S.nome}. As semanas contam de segunda a domingo e só entram quando terminam.</p>
        {!ev.length && <p className="empty">Ainda não fechou nenhuma semana. A primeira conta no domingo.</p>}
        <ul className="kv">{ev.map((e, i) => <li key={i}><span><span>{e.tipo === 'perfeito' ? 'Mês perfeito' : `${e.tipo === 'semana' ? 'Semana até ' + fmtD(e.d) : 'Mês de ' + fmtD(e.d).split(' ')[1]} · ${budgetName(e.b, catName)}`}{e.gasto != null && <small> · {eur(e.gasto)} de {eur(e.limite)}</small>}</span></span><b className={'num ' + (e.pts > 0 ? 'pos' : 'neg')}>{e.pts > 0 ? '+' : ''}{e.pts}</b></li>)}</ul>
      </Sheet>}
    </Section>
  )
}

function BudgetSheet ({ onClose }) {
  const D = useData()
  const [c, setC] = useState(SPEND_CATS[0].id)
  const [sub, setSub] = useState('')
  const [v, setV] = useState('')
  const [vals, setVals] = useState({})
  const [busy, setBusy] = useState(false)
  // sugestão: o que gastaste no mês passado
  const prev = D.mesAnterior.filter(r => r.fluxo2 === 'gasto' && r.estado !== 'no extrato' && r.categoria === c && (!sub || r.subcategoria === sub)).reduce((s, r) => s - (r.impacto_c ?? r.valor_c), 0)
  async function add () {
    const l = cents(v); if (!l) return toast('Escreve um valor maior que 0.')
    setBusy(true)
    try { await D.saveBudget({ categoria: c, subcategoria: sub, limite_c: l, desde: monthOf(today()) }); setV(''); setSub(''); toast('Orçamento guardado.') } catch (e) { toast('Não guardei: ' + e.message) }
    setBusy(false)
  }
  async function saveAll () {
    setBusy(true)
    try {
      for (const b of D.orcamentos) { const s = vals[b.id]; if (s == null || s === '') continue; const l = cents(s); if (!l) throw new Error('valor inválido em ' + budgetName(b, catName)); if (l !== b.limite_c) await D.saveBudget({ id: b.id, categoria: b.categoria, subcategoria: b.subcategoria, limite_c: l, desde: b.desde }) }
      onClose()
    } catch (e) { toast('Não guardei: ' + e.message) }
    setBusy(false)
  }
  return (
    <Sheet title="Orçamentos por mês" onClose={onClose}>
      {D.orcamentos.length > 0 && <ul className="kv" style={{ marginTop: 0 }}>{D.orcamentos.map(b => (
        <li key={b.id}><span>{budgetName(b, catName)}</span><span style={{ gap: 6 }}><input className="inl" inputMode="decimal" placeholder={(b.limite_c / 100).toFixed(2).replace('.', ',')} value={vals[b.id] ?? ''} onChange={e => setVals(o => ({ ...o, [b.id]: e.target.value }))} aria-label={'Limite de ' + budgetName(b, catName)} /><button className="linkbtn neg" type="button" onClick={() => D.removeBudget(b.id)}>Tirar</button></span></li>
      ))}</ul>}
      <h3 className="sub-h">Novo orçamento</h3>
      <div className="grid2">
        <label className="field">Categoria<select value={c} onChange={e => { setC(e.target.value); setSub('') }}>{SPEND_CATS.map(x => <option key={x.id} value={x.id}>{x.nome}</option>)}</select></label>
        <label className="field">Subcategoria<select value={sub} onChange={e => setSub(e.target.value)}><option value="">Toda a categoria</option>{cat(c).subs.map(x => <option key={x}>{x}</option>)}</select></label>
      </div>
      <label className="field">Limite por mês (€)<input inputMode="decimal" value={v} placeholder={prev > 0 ? (Math.ceil(prev / 500) * 5).toString() : '50'} onChange={e => setV(e.target.value)} /></label>
      {prev > 0 && <p className="note" style={{ marginTop: -4 }}>No mês passado gastaste {eur(prev)} aqui.</p>}
      <div className="row2">
        <button className="btn" type="button" disabled={busy} onClick={add}>Adicionar</button>
        <button className="btn primary" type="button" disabled={busy} onClick={saveAll}>Feito</button>
      </div>
    </Sheet>
  )
}
