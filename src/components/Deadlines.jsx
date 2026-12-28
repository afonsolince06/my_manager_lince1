import { useNavigate } from 'react-router-dom'
import { useData } from '../lib/store.jsx'
import { TIPOS } from '../lib/hub.js'
import { fmtD } from '../lib/format.js'

/** prazos lado a lado, do mais próximo para o mais longe. L vem de hub.prazos() */
export default function Deadlines ({ L, onTask }) {
  const D = useData(); const nav = useNavigate()
  // o prazo do projeto não se repete se já houver um exame ou entrega dele no mesmo dia
  const P = L.filter(p => p.tipo !== 'projeto' || !L.some(x => x.tipo !== 'projeto' && x.projeto === p.projeto && x.data === p.data))
  if (!P.length) return null
  const abrir = p => { const t = p.k[0] === 't' && D.tarefas.find(x => 't' + x.id === p.k); if (t && onTask) return onTask(t); const pj = D.projetos.find(x => x.nome === p.projeto); nav(pj ? '/projetos/' + pj.id : '/dia') }
  return (
    <div className="dls">{P.map(p => (
      <button key={p.k} type="button" className={p.faltam <= 2 ? 'urg' : p.faltam <= 7 ? 'soon' : ''} onClick={() => abrir(p)}>
        <span className="dl-n"><b className="num">{p.faltam === 0 ? 'Hoje' : p.faltam}</b>{p.faltam > 0 && <small>{p.faltam === 1 ? 'dia' : 'dias'}</small>}</span>
        <b>{p.titulo}</b>
        <small>{TIPOS[p.tipo]?.t || 'Prazo do projeto'} · {fmtD(p.data)}{p.hora ? ' ' + p.hora : ''}</small>
      </button>))}
    </div>
  )
}
