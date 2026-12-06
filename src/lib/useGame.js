import { useMemo } from 'react'
import { useData } from './store.jsx'
import { events, score } from './game.js'
import { lifeEvents, rotinaSeq } from './life.js'
import { today, diaHoje } from './format.js'

// um só jogo: orçamentos + tarefas + rotinas
export function useGame () {
  const D = useData(); const t = today(); const td = diaHoje()
  return useMemo(() => {
    const rows = D.all.filter(r => r.estado !== 'no extrato')
    const orc = events(rows, D.orcamentos, t)
    const life = lifeEvents(D.tarefas, D.rotinas, D.feitos, td)
    const ev = [...orc, ...life].sort((a, b) => b.d.localeCompare(a.d))
    const s = score(ev)
    return { ev, orc, life, ...s, seqRotinas: rotinaSeq(D.rotinas, D.feitos, td), hoje: life.filter(e => e.d === td).reduce((a, e) => a + e.pts, 0) }
  }, [D.all, D.orcamentos, D.tarefas, D.rotinas, D.feitos, t, td])
}
