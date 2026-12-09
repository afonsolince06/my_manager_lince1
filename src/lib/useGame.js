import { useMemo } from 'react'
import { useData } from './store.jsx'
import { events } from './game.js'
import { lifeEvents } from './life.js'
import { play } from './rpg.js'
import { today, diaHoje } from './format.js'

// um só jogo: orçamentos + tarefas + rotinas + missões
export function useGame () {
  const D = useData(); const t = today(); const td = diaHoje()
  const hourKey = new Date().getHours()
  return useMemo(() => {
    const rows = D.all.filter(r => r.estado !== 'no extrato')
    const base = [...events(rows, D.orcamentos, t), ...lifeEvents(D.tarefas, D.rotinas, D.feitos, td)]
    return play({ base, rows, tarefas: D.tarefas, rotinas: D.rotinas, feitos: D.feitos, resgates: D.resgates, hoje: td, agora: new Date() })
  }, [D.all, D.orcamentos, D.tarefas, D.rotinas, D.feitos, D.resgates, t, td, hourKey])
}
