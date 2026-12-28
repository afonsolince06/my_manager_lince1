import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useData } from '../lib/store.jsx'
import { monthStatus, budgetName, PTS } from '../lib/game.js'
import GameCard from './Game.jsx'
import { SPEND_CATS, cat, catName } from '../lib/categories.js'
import { eur, today, monthOf, cents } from '../lib/format.js'
import { Icon, Section, Sheet, toast } from './ui.jsx'

export default function Budgets () {
  const D = useData(); const nav = useNavigate()
  const [edit, setEdit] = useState(false)
  const t = today()
  // o jogo usa todas as contas, mesmo com um filtro de conta ligado
  const all = useMemo(() => D.all.filter(r => r.estado !== 'no extrato'), [D.all])
  const B = D.orcamentos
  const m = D.month
  const isNow = m === monthOf(t)
  const rows = B.filter(b => b.desde <= m || isNow).map(b => ({ b, s: monthStatus(all, b, m, t) }))
  const emJogo = rows.length ? rows.filter(x => x.s.gasto <= x.s.limite).length : 0

  return (
    <Section id="orc" title="Orçamentos">
      {!B.length && <>
        <p className="note" style={{ marginTop: 0 }}>Define quanto queres gastar por mês em cada categoria. Cada semana dentro do limite dá +{PTS.semana} ponto e cada semana acima tira {Math.abs(PTS.semanaFalha)}. No fim do mês, cumprir dá +{PTS.mes}, e se gastares menos de 80 % do limite ganhas mais +{PTS.mesFolga}. Um mês com todos os orçamentos cumpridos dá +{PTS.perfeito}.</p>
        <button className="btn primary" type="button" style={{ width: '100%', marginTop: 12 }} onClick={() => setEdit(true)}>Definir orçamentos</button>
      </>}
      {B.length > 0 && <>
        <GameCard />
        <ul className="budg">
          {rows.map(({ b, s }) => {
            const over = s.gasto > s.limite, behind = !over && s.gasto > s.ritmo
            const k = over ? 'over' : behind ? 'behind' : 'good'
            return (
              <li key={b.id}><button type="button" className={k} onClick={() => nav('/categoria/' + encodeURIComponent(b.categoria))}>
                <span className="bu-h"><Icon n={cat(b.categoria).ic || 'help'} s={16} /><span>{b.subcategoria || catName(b.categoria)}</span></span>
                <b className="num">{eur(Math.abs(s.falta))}</b>
                <span className="bu-s">{over ? 'acima do limite' : s.fechado ? 'por gastar, cumpriste' : behind ? 'livres, mas vais depressa' : 'livres, no ritmo'}</span>
                <span className="track"><i style={{ width: Math.min(100, Math.max(2, s.gasto / s.limite * 100)) + '%' }} />{!s.fechado && <em style={{ left: Math.min(100, s.ritmo / s.limite * 100) + '%' }} title="onde devias estar hoje" />}</span>
                <small className="num">{eur(s.gasto)} de {eur(s.limite)}</small>
              </button></li>
            )
          })}
        </ul>
        {isNow && rows.length > 0 && <p className="note">{emJogo === rows.length ? `Estás dentro em todos. Se acabares o mês assim, ganhas ${rows.length * PTS.mes + PTS.perfeito} pontos.` : `Estás dentro em ${emJogo} de ${rows.length}.`} A marca na barra mostra onde devias estar hoje.</p>}
        <button className="btn" type="button" style={{ width: '100%', marginTop: 12 }} onClick={() => setEdit(true)}>Editar orçamentos</button>
      </>}
      {edit && <BudgetSheet onClose={() => setEdit(false)} />}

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
