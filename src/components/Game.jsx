import { useState } from 'react'
import { useGame } from '../lib/useGame.js'
import { budgetName } from '../lib/game.js'
import { catName } from '../lib/categories.js'
import { eur, fmtD } from '../lib/format.js'
import { Sheet } from './ui.jsx'

const label = e => ({
  semana: () => `Semana até ${fmtD(e.d)} · ${budgetName(e.b, catName)}`,
  mes: () => `Mês de ${fmtD(e.d).split(' ')[1]} · ${budgetName(e.b, catName)}`,
  perfeito: () => 'Mês perfeito nos orçamentos',
  tarefa: () => 'Tarefa feita · ' + e.txt,
  'tarefa-atrasada': () => 'Tarefa atrasada · ' + e.txt,
  rotina: () => 'Rotina · ' + e.txt,
  'rotina-falhada': () => 'Rotina falhada · ' + e.txt,
  'dia-perfeito': () => 'Dia perfeito nas rotinas'
}[e.tipo] || (() => e.tipo))()

export default function GameCard () {
  const G = useGame()
  const [open, setOpen] = useState(false)
  const seq = Math.max(G.seq, G.seqRotinas)
  return (
    <>
      <button type="button" className="game" onClick={() => setOpen(true)}>
        <span className="g-lvl">{G.nivel}</span>
        <span className="g-t"><b>{G.nome}</b><small>{G.pontos} pontos{G.hoje ? ` · hoje ${G.hoje > 0 ? '+' : ''}${G.hoje}` : ''} · faltam {Math.max(0, G.base + G.need - Math.max(0, G.pontos))} para o nível {G.nivel + 1}</small><span className="track"><i style={{ width: G.prog * 100 + '%' }} /></span></span>
        {seq > 0 && <span className="g-seq" title="sequência">🔥 {seq}</span>}
      </button>
      {open && <Sheet title="Os teus pontos" onClose={() => setOpen(false)}>
        <p className="note" style={{ marginTop: 0 }}>Nível {G.nivel}, {G.nome}. O 🔥 conta os dias seguidos com todas as rotinas feitas ou as semanas seguidas dentro dos orçamentos (o que for maior).</p>
        {!G.ev.length && <p className="empty">Ainda sem pontos. Faz uma tarefa ou uma rotina para começar.</p>}
        <ul className="kv">{G.ev.slice(0, 150).map((e, i) => <li key={i}><span><span>{label(e)}{e.gasto != null && <small> · {eur(e.gasto)} de {eur(e.limite)}</small>}<small> · {fmtD(e.d)}</small></span></span><b className={'num ' + (e.pts > 0 ? 'pos' : 'neg')}>{e.pts > 0 ? '+' : ''}{e.pts}</b></li>)}</ul>
      </Sheet>}
    </>
  )
}
