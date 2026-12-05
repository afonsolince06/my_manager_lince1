// Pontos do dia a dia: tarefas feitas, rotinas cumpridas (ou falhadas) e dias perfeitos.
import { isoDay } from './format.js'
export const LIFE_PTS = { rotinaFalha: -1, diaPerfeito: 2, tarefaAtrasada: -1 }
const addDays = (d, n) => { const x = new Date(d + 'T12:00'); x.setDate(x.getDate() + n); return isoDay(x) }
const dow = d => new Date(d + 'T12:00').getDay()
export const rotinaHoje = (r, d) => r.ativo && r.desde <= d && r.dias.includes(dow(d))

/** eventos no mesmo formato do jogo dos orçamentos: {d, tipo, pts, txt} */
export function lifeEvents (tarefas, rotinas, feitos, today) {
  const ev = []
  for (const t of tarefas) {
    if (t.feito && t.feito_em) ev.push({ d: isoDay(new Date(t.feito_em)), tipo: 'tarefa', pts: t.pontos, txt: t.titulo })
    else if (!t.feito && t.data && t.data < today) ev.push({ d: addDays(t.data, 1), tipo: 'tarefa-atrasada', pts: LIFE_PTS.tarefaAtrasada, txt: t.titulo })
  }
  const done = new Set(feitos.map(f => f.rotina_id + '|' + f.dia))
  const start = rotinas.reduce((m, r) => (r.desde < m ? r.desde : m), today)
  for (let d = start; d <= today; d = addDays(d, 1)) {
    const hoje = rotinas.filter(r => rotinaHoje(r, d))
    let all = hoje.length > 0
    for (const r of hoje) {
      if (done.has(r.id + '|' + d)) ev.push({ d, tipo: 'rotina', pts: r.pontos, txt: r.titulo })
      else { all = false; if (d < today) ev.push({ d, tipo: 'rotina-falhada', pts: LIFE_PTS.rotinaFalha, txt: r.titulo }) }
    }
    if (all) ev.push({ d, tipo: 'dia-perfeito', pts: LIFE_PTS.diaPerfeito, txt: 'Todas as rotinas do dia' })
  }
  return ev
}
/** dias seguidos com todas as rotinas feitas (hoje só conta se já estiver completo) */
export function rotinaSeq (rotinas, feitos, today) {
  const done = new Set(feitos.map(f => f.rotina_id + '|' + f.dia))
  let n = 0
  for (let d = today, k = 0; k < 400; d = addDays(d, -1), k++) {
    const hoje = rotinas.filter(r => rotinaHoje(r, d)); if (!hoje.length) { if (d < (rotinas[0]?.desde || today)) break; continue }
    const ok = hoje.every(r => done.has(r.id + '|' + d))
    if (ok) n++; else if (d !== today) break
  }
  return n
}
