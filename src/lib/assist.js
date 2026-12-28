// Pedidos de "assistente pessoal" no chat: planear o dia, resumo da semana, foco, prazos. Tudo local.
import { norm, eur, fmtD } from './format.js'
import { planDay, semana, prazos, faltamTxt, TIPOS, ativa } from './hub.js'

/** "lembra-me de…", "tarefa: …", "tenho de…" → o texto da tarefa (ou null se não for um pedido desses) */
export function pedidoTarefa (t) {
  if (/\?\s*$/.test(t)) return null
  const m = t.trim().match(/^(?:lembra-?\s?me\s+(?:de\s+|que\s+|para\s+)?|(?:nova\s+|criar?\s+)?tarefa\s*:?\s+|tenho\s+(?:de|que)\s+)(.+)/i)
  return m ? m[1][0].toUpperCase() + m[1].slice(1) : null
}

export function intent (t) {
  const s = norm(t)
  if (/\b(planeia|planear|planeja|organiza)\b.*\b(dia|hoje)\b|\bplano (do|de) (dia|hoje)\b/.test(s)) return 'plano'
  if (/\b(resumo|revisao|balanco)\b.*\bsemana\b|\bcomo (foi|correu) a semana\b/.test(s)) return 'semana'
  if (/\b(foco|focar|prioridade|prioridades)\b|\bo que (devo|tenho de|tenho que) fazer\b/.test(s)) return 'foco'
  if (/\b(prazos?|exames?|entregas?)\b/.test(s) && !/\bgast/.test(s)) return 'prazos'
  return null
}

export function planoMsg ({ eventos, tarefas, hoje, agoraMin }) {
  const p = planDay({ eventos, tarefas, hoje, agoraMin })
  return { who: 'plan', blocos: p.blocos, sobra: p.sobra.map(t => t.titulo), state: 'pending' }
}

export function semanaTxt ({ rows, tarefas, sono, ctx }, hoje) {
  const w = semana({ rows, tarefas, sono, ctx }, hoje)
  const parts = [`Últimos 7 dias (${fmtD(w.ini)} a ${fmtD(w.fim)}):`, `• Pontuação média ${w.score ?? '—'}${w.score != null ? '%' : ''}`, `• ${w.feitas} ${w.feitas === 1 ? 'tarefa feita' : 'tarefas feitas'}`, `• Gastaste ${eur(w.gasto)}`]
  if (w.sonoMed) parts.push(`• Dormiste em média ${Math.floor(w.sonoMed / 60)}h${String(w.sonoMed % 60).padStart(2, '0')}`)
  const atras = tarefas.filter(t => !t.feito && ativa(t) && t.data && t.data < hoje).length
  if (atras) parts.push(`Tens ${atras} ${atras === 1 ? 'tarefa atrasada' : 'tarefas atrasadas'}. Começa a semana por aí.`)
  return parts.join('\n')
}

export function focoTxt ({ tarefas, projetos, hoje }) {
  const A = tarefas.filter(t => !t.feito && ativa(t))
  const pz = prazos(tarefas, projetos, hoje, 7)
  const top = A.filter(t => t.data && t.data <= hoje).sort((a, b) => (b.prioridade || 0) - (a.prioridade || 0) || (a.data || '').localeCompare(b.data || '')).slice(0, 3)
  const out = []
  if (pz[0]) out.push(`O mais urgente: ${TIPOS[pz[0].tipo]?.t || 'prazo'} «${pz[0].titulo}», ${faltamTxt(pz[0].faltam)}.`)
  if (top.length) out.push('Hoje, por esta ordem:\n' + top.map((t, i) => `${i + 1}. ${t.titulo}${t.data < hoje ? ' (atrasada)' : ''}${t.area ? ' · ' + t.area : ''}`).join('\n'))
  if (!out.length) out.push('Não tens nada urgente nem tarefas para hoje. Bom momento para adiantar um projeto.')
  return out.join('\n\n')
}

export function prazosTxt ({ tarefas, projetos, hoje }) {
  const pz = prazos(tarefas, projetos, hoje, 60)
  if (!pz.length) return 'Não tens exames, entregas nem prazos de projetos nos próximos 60 dias. Podes criá-los na Início › Exame ou entrega.'
  return 'Próximos prazos:\n' + pz.slice(0, 8).map(p => `• ${fmtD(p.data)} · ${TIPOS[p.tipo]?.e || '📁'} ${p.titulo} (${faltamTxt(p.faltam)})`).join('\n')
}
