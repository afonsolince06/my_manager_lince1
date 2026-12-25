import { useMemo, useState } from 'react'
import { Sheet, Seg, toast } from './ui.jsx'
import { CATS, cat } from '../lib/categories.js'
import { useData, FLUXO } from '../lib/store.jsx'
import { cents, eur, fmtD } from '../lib/format.js'
import { fluxoOf } from '../lib/categories.js'
import { parse, arrow, CONTAS } from '../lib/parser.js'
import { parDe } from '../lib/model.js'

export default function EditSheet ({ r, onClose }) {
  const D = useData()
  const ext = r.origem === 'extrato'
  const [f, setF] = useState({ io: r.valor_c > 0 ? 'in' : 'out', val: (Math.abs(r.valor_c) / 100).toFixed(2).replace('.', ','), data: r.data, descricao: r.descricao, categoria: r.categoria, subcategoria: r.subcategoria || '', conta: r.conta, pessoa: r.pessoa || '', nota: r.nota || '' })
  // entre contas registado no assistente: a outra metade (saída numa conta, entrada na outra)
  const par = useMemo(() => parDe(r, D.all), [D.all, r])
  const [conta2, setConta2] = useState(par ? par.conta : '')
  const [all, setAll] = useState(false)
  const [del, setDel] = useState(false)
  const [busy, setBusy] = useState(false)
  const set = (k, v) => setF(x => ({ ...x, [k]: v, ...(k === 'categoria' ? { subcategoria: '' } : {}) }))
  // com as duas metades mostra-se de onde sai e para onde entra; "gastei/recebi" não se aplica
  const [sai, entra] = f.io === 'out' ? [f.conta, conta2] : [conta2, f.conta]
  const interno = fluxoOf(f.categoria) === 'interno'
  function setContas (s, e) {
    setF(x => ({ ...x, conta: x.io === 'out' ? s : e, descricao: x.descricao === arrow(sai, entra) ? arrow(s, e) : x.descricao }))
    setConta2(f.io === 'out' ? e : s)
  }
  const contaOpts = extra => [...new Set([...D.contas, ...CONTAS, extra])].map(c => <option key={c}>{c}</option>)
  const subs = useMemo(() => [...new Set([...cat(f.categoria).subs, ...D.all.filter(x => x.categoria === f.categoria && x.subcategoria).map(x => x.subcategoria)])], [f.categoria, D.all])
  // movimentos iguais (mesma descrição e pessoa) para aplicar a mesma categoria de uma vez
  const iguais = useMemo(() => D.all.filter(x => x.id !== r.id && x.origem === 'extrato' && x.descricao === r.descricao && x.pessoa === r.pessoa && x.categoria === r.categoria && !/^(MB Way|Transfer)/i.test(r.descricao)), [D.all, r])
  async function save () {
    setBusy(true)
    try {
      const patch = { descricao: f.descricao.trim(), categoria: f.categoria, subcategoria: f.subcategoria.trim(), pessoa: f.pessoa.trim(), nota: f.nota, conta: f.conta, fluxo: FLUXO[fluxoOf(f.categoria)], confirmado: true }
      if (par) { // a descrição "Revolut → Santander" acompanha as contas escolhidas
        const [o1, i1] = r.valor_c < 0 ? [r.conta, par.conta] : [par.conta, r.conta]
        const [o2, i2] = f.io === 'out' ? [f.conta, conta2] : [conta2, f.conta]
        if (patch.descricao === `${o1} → ${i1}`) patch.descricao = `${o2} → ${i2}`
      }
      if (!ext) { const c = cents(f.val); if (!c) { toast('Falta o valor.'); setBusy(false); return } Object.assign(patch, { valor_c: f.io === 'in' ? c : -c, data: f.data }) }
      if (ext && f.categoria !== r.categoria) patch.impacto_c = null // nova categoria: conta o valor todo
      await D.update(r.id, patch)
      if (par) { const c = Math.abs(patch.valor_c ?? r.valor_c); const meOut = (patch.valor_c ?? r.valor_c) < 0; await D.update(par.id, { descricao: patch.descricao, categoria: patch.categoria, subcategoria: patch.subcategoria, fluxo: patch.fluxo, nota: patch.nota, data: patch.data ?? r.data, valor_c: meOut ? c : -c, conta: conta2 || par.conta, confirmado: true }) }
      if (all && iguais.length) await D.updateMany(iguais.map(x => x.id), { categoria: patch.categoria, subcategoria: patch.subcategoria, fluxo: patch.fluxo })
      if (r.texto_original && !par) { const p = parse(r.texto_original, { pessoas: D.pessoas }); if (p.parsedDesc && (p.parsedDesc !== patch.descricao || p.cat !== patch.categoria || (p.io || 'out') !== f.io)) D.learn({ de: p.parsedDesc.toLowerCase(), para: patch.descricao, categoria: patch.categoria, subcategoria: patch.subcategoria, sentido: f.io }) }
      toast('Guardado.'); onClose()
    } catch (e) { toast('Não foi possível guardar: ' + e.message) }
    setBusy(false)
  }
  async function remove () {
    if (!del) { setDel(true); setTimeout(() => setDel(false), 3000); return }
    const copy = { ...r }; delete copy.id; for (const k of ['estado', 'par', 'fluxo2', 'neutro']) delete copy[k]
    const copy2 = par ? { ...par } : null; if (copy2) { delete copy2.id; for (const k of ['estado', 'par', 'fluxo2', 'neutro']) delete copy2[k] }
    try { await D.remove(r.id); if (par) await D.remove(par.id); onClose(); toast('Apagado.', async () => { await D.add(copy); if (copy2) await D.add(copy2) }) } catch (e) { toast('Não foi possível apagar.') }
  }
  return (
    <Sheet title={ext ? 'Movimento do extrato' : par ? 'Entre as tuas contas' : 'Editar registo'} onClose={onClose}>
      {ext
        ? <p className="lead"><b className={r.valor_c > 0 ? 'pos' : ''}>{(r.valor_c > 0 ? '+' : '−') + f.val + ' €'}</b> · {fmtD(r.data)} · {r.conta}<br /><small>O valor e a data vêm do banco. Podes mudar a categoria, a pessoa e a descrição.</small></p>
        : <>
          {par
            ? <>
              <div className="xc-flow">
                <span><small>Sai de</small><b>{sai}</b><em className="num">−{eur(cents(f.val))}</em></span>
                <span className="xc-arr" aria-hidden="true">→</span>
                <span><small>Entra em</small><b>{entra}</b><em className="num pos">+{eur(cents(f.val))}</em></span>
              </div>
              <p className="note flow-n"><span>Muda de sítio, não conta como gasto nem como receita.</span><button type="button" className="linkbtn" onClick={() => setContas(entra, sai)}>inverter</button></p>
            </>
            : <Seg value={f.io} onChange={v => set('io', v)} options={interno ? [['out', 'Saiu da conta'], ['in', 'Entrou na conta']] : [['out', 'Saída (gastei)'], ['in', 'Entrada (recebi)']]} />}
          <div className="grid2">
            <label className="field">Valor (€)<input inputMode="decimal" value={f.val} onChange={e => set('val', e.target.value)} /></label>
            <label className="field">Data<input type="date" value={f.data} onChange={e => set('data', e.target.value)} /></label>
          </div>
        </>}
      {r.estado && r.origem !== 'extrato' && <p className="note">{r.estado === 'no extrato' ? '✓ Já está no extrato, por isso não conta a dobrar.' : r.estado === 'por confirmar' ? 'Veio do atalho do iPhone. Ao guardar fica confirmado.' : r.estado === 'sem par' ? 'Não encontrei este valor no extrato. Confirma se está certo.' : ''}</p>}
      <label className="field">Descrição<input value={f.descricao} onChange={e => set('descricao', e.target.value)} /></label>
      {!par && <div className="grid2">
        <label className="field">Categoria<select value={f.categoria} onChange={e => set('categoria', e.target.value)}>{CATS.map(c => <option key={c.id} value={c.id}>{c.nome}</option>)}</select></label>
        <label className="field">Subcategoria<input list="subs" value={f.subcategoria} placeholder="ex.: TVDE noite" onChange={e => set('subcategoria', e.target.value)} /><datalist id="subs">{subs.map(s => <option key={s} value={s} />)}</datalist></label>
      </div>}
      {!par && subs.length > 0 && <div className="chips">{subs.map(s => <button key={s} type="button" className="chip" aria-pressed={f.subcategoria === s} onClick={() => set('subcategoria', f.subcategoria === s ? '' : s)}>{s}</button>)}</div>}
      {par
        ? <div className="grid2">
          <label className="field">Sai de<select value={sai} onChange={e => setContas(e.target.value, e.target.value === entra ? sai : entra)}>{contaOpts(sai)}</select></label>
          <label className="field">Entra em<select value={entra} onChange={e => setContas(e.target.value === sai ? entra : sai, e.target.value)}>{contaOpts(entra)}</select></label>
        </div>
        : <div className="grid2">
          <label className="field">Pessoa<input list="ppl" value={f.pessoa} placeholder="opcional" onChange={e => set('pessoa', e.target.value)} /><datalist id="ppl">{D.pessoas.map(p => <option key={p} value={p} />)}</datalist></label>
          <label className="field">{interno ? (f.io === 'out' ? 'Sai de' : 'Entra em') : 'Conta'}<select value={f.conta} disabled={ext} onChange={e => set('conta', e.target.value)}>{contaOpts(f.conta)}</select></label>
        </div>}
      {f.pessoa && cat(f.categoria).fluxo === 'amigos' && <p className="note">Dica: escolhe para que foi (ex.: Mobilidade › TVDE noite). Assim conta nesse gasto, e o que te devolvem desconta.</p>}
      <label className="field">Nota<input value={f.nota} placeholder="opcional" onChange={e => set('nota', e.target.value)} /></label>
      {iguais.length > 0 && f.categoria !== r.categoria && <label className="check"><input type="checkbox" checked={all} onChange={e => setAll(e.target.checked)} /> Aplicar também aos outros {iguais.length} movimentos “{r.descricao}”</label>}
      <div className="row-btns">
        {!ext && <button type="button" className={'btn danger' + (del ? ' on' : '')} onClick={remove}>{del ? 'Toca outra vez' : 'Apagar'}</button>}
        <button type="button" className="btn primary" disabled={busy} onClick={save}>Guardar</button>
      </div>
    </Sheet>
  )
}
