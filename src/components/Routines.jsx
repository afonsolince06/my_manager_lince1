import { useState } from 'react'
import { useData } from '../lib/store.jsx'
import { rotinaHoje, LIFE_PTS } from '../lib/life.js'
import { historico, seguidas } from '../lib/dias.js'
import { diaHoje, fmtD } from '../lib/format.js'
import { Icon, Sheet, toast } from './ui.jsx'

export const DIAS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado']
const DL = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S']
const dow = d => new Date(d + 'T12:00').getDay()
const quando = r => r.dias.length === 7 ? 'todos os dias' : r.dias.slice().sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7)).map(d => DIAS[d].slice(0, 3).toLowerCase()).join(', ')

export function useRotinas () {
  const D = useData(); const t = diaHoje()
  const hoje = D.rotinas.filter(r => rotinaHoje(r, t))
  const feita = (id, dia = t) => D.feitos.some(f => f.rotina_id === id && f.dia === dia)
  async function toggle (r) {
    const on = !feita(r.id)
    try {
      await D.toggleRotina(r.id, t, on)
      if (on) { const resto = hoje.filter(x => x.id !== r.id && !feita(x.id)).length; toast(resto ? `+${r.pontos}. ${resto === 1 ? 'Falta 1.' : `Faltam ${resto}.`}` : `+${r.pontos} e +${LIFE_PTS.diaPerfeito} pelo dia perfeito!`) }
    } catch (er) { toast('Não guardei: ' + er.message) }
  }
  return { hoje, feita, toggle, feitas: hoje.filter(r => feita(r.id)).length }
}

/** rotinas de hoje; com semana, mostra também os últimos 7 dias de cada uma */
export function RoutineList ({ semana }) {
  const D = useData(); const t = diaHoje(); const { hoje, feita, toggle } = useRotinas()
  const [ver, setVer] = useState(null)
  const aberta = ver && D.rotinas.find(r => r.id === ver)
  return (
    <>
      <ul className={'rots' + (semana ? ' sem' : '')}>{hoje.map(r => { const ok = feita(r.id), seq = seguidas(r, D.feitos, t); return (
        <li key={r.id} className={ok ? 'done' : ''}>
          <button type="button" className="chk" aria-pressed={ok} aria-label={(ok ? 'Desmarcar ' : 'Marcar ') + r.titulo} onClick={() => toggle(r)}>{ok && <Icon n="check" s={18} />}</button>
          <button type="button" className="r-t" onClick={() => (semana ? setVer(r.id) : toggle(r))} tabIndex={semana ? 0 : -1}>
            <span className="r-n">{r.titulo}<small>{seq > 1 ? `${seq} seguidas` : quando(r)}</small></span>
            {semana && <span className="r-w" aria-hidden="true">{historico(r, D.feitos, t).map(x => <i key={x.d} className={x.e}>{DL[dow(x.d)]}</i>)}</span>}
          </button>
        </li>) })}</ul>
      {aberta && <RoutineSheet r={aberta} onClose={() => setVer(null)} />}
    </>
  )
}

// histórico de uma rotina: 5 semanas, dá para corrigir um dia que ficou por marcar
function RoutineSheet ({ r, onClose }) {
  const D = useData(); const t = diaHoje()
  const n = 28 + ((dow(t) + 6) % 7) + 1 // começa sempre a uma segunda
  const H = historico(r, D.feitos, t, n)
  const conta = H.filter(x => x.e === 'feita' || x.e === 'falhada')
  const feitas = conta.filter(x => x.e === 'feita').length
  const muda = async (d, on) => { try { await D.toggleRotina(r.id, d, on) } catch (e) { toast('Não guardei: ' + e.message) } }
  async function dia (x) { const on = x.e !== 'feita'; await muda(x.d, on); toast(`${fmtD(x.d)}: ${on ? 'feita' : 'por fazer'}.`, () => muda(x.d, !on)) }
  return (
    <Sheet title={r.titulo} onClose={onClose}>
      <div className="trio">
        <div><span>Seguidas</span><b className="num">{seguidas(r, D.feitos, t)}</b></div>
        <div><span>Últimas 5 semanas</span><b className="num">{conta.length ? Math.round(feitas / conta.length * 100) + '%' : '—'}</b></div>
        <div><span>Pontos</span><b className="num">+{r.pontos}</b></div>
      </div>
      <div className="r-cal">
        {['S', 'T', 'Q', 'Q', 'S', 'S', 'D'].map((l, i) => <span key={i}>{l}</span>)}
        {H.map(x => <button key={x.d} type="button" className={x.e} disabled={x.e === 'livre'} aria-pressed={x.e === 'feita'} aria-label={`${fmtD(x.d)}: ${{ feita: 'feita', falhada: 'falhada', hoje: 'por fazer', livre: 'não calhava' }[x.e]}`} onClick={() => dia(x)}>{+x.d.slice(8)}</button>)}
      </div>
      <p className="note">Calha {quando(r)}. Esqueceste-te de marcar um dia? Toca nele para corrigir. Os pontos acertam-se sozinhos.</p>
    </Sheet>
  )
}

export function RotSheet ({ onClose }) {
  const D = useData()
  const [titulo, setTitulo] = useState(''); const [dias, setDias] = useState([1, 2, 3, 4, 5]); const [pts, setPts] = useState(1)
  const ativas = D.rotinas.filter(r => r.ativo)
  async function add () {
    if (!titulo.trim()) return toast('Dá um nome à rotina.'); if (!dias.length) return toast('Escolhe pelo menos um dia.')
    try { await D.addRotina({ titulo: titulo.trim(), dias, pontos: pts, desde: diaHoje() }); setTitulo(''); toast('Rotina criada.') } catch (e) { toast('Não guardei: ' + e.message) }
  }
  return (
    <Sheet title="Rotinas" onClose={onClose}>
      {ativas.length > 0 && <ul className="kv" style={{ marginTop: 0 }}>{ativas.map(r => <li key={r.id}><span className="bal-acc"><span>{r.titulo}</span><small>{quando(r)} · +{r.pontos}</small></span><button className="linkbtn neg" type="button" onClick={() => D.updateRotina(r.id, { ativo: false })}>Parar</button></li>)}</ul>}
      <h3 className="sub-h">Nova rotina</h3>
      <label className="field">Nome<input value={titulo} onChange={e => setTitulo(e.target.value)} placeholder="Ginásio, ler 20 min, estudar…" /></label>
      <p className="note" style={{ marginTop: 0 }}>Dias</p>
      <div className="days">{[1, 2, 3, 4, 5, 6, 0].map(d => <button key={d} type="button" className="chip" aria-pressed={dias.includes(d)} aria-label={DIAS[d]} onClick={() => setDias(ds => ds.includes(d) ? ds.filter(x => x !== d) : [...ds, d])}>{DL[d]}</button>)}</div>
      <div className="chips">{[[1, '+1'], [2, '+2'], [3, '+3']].map(([v, l]) => <button key={v} type="button" className="chip" aria-pressed={pts === v} onClick={() => setPts(v)}>{l} pontos</button>)}</div>
      <div className="row2"><button className="btn" type="button" onClick={add}>Adicionar</button><button className="btn primary" type="button" onClick={onClose}>Feito</button></div>
    </Sheet>
  )
}
