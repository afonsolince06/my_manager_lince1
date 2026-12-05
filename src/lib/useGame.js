import { useMemo } from 'react'
import { useData } from './store.jsx'
import { events, score } from './game.js'
import { lifeEvents, rotinaSeq } from './life.js'
import { today } from './format.js'

// um só jogo: orçamentos + tarefas + rotinas
export function useGame () {
  const D = useData(); const t = today()
  return useMemo(() => {
    const rows = D.all.filter(r => r.estado !== 'no extrato')
    const orc = events(rows, D.orcamentos, t)
    const life = lifeEvents(D.tarefas, D.rotinas, D.feitos, t)
    const ev = [...orc, ...life].sort((a, b) => b.d.localeCompare(a.d))
    const s = score(ev)
    return { ev, orc, life, ...s, seqRotinas: rotinaSeq(D.rotinas, D.feitos, t), hoje: life.filter(e => e.d === t).reduce((a, e) => a + e.pts, 0) }
  }, [D.all, D.orcamentos, D.tarefas, D.rotinas, D.feitos, t])
}
