// Resumo para o widget do iPhone: as mesmas contas da Início e do Dinheiro, num JSON pequeno.
import { reconcile, counted, summary, efeito } from './model.js'
import { accountSeries, balanceContas, contaNoSaldo } from './balance.js'
import { porDia, semanaAneis, aSeguir, prazos, ativa, areaInfo, diasEntre, addDays } from './hub.js'
import { rotinaHoje } from './life.js'
import { isoDay, diaDe, monthOf, MES, MESES, cap } from './format.js'

const SEM_AREA = '#a8a4a0'
const AZUL = '#BCE1FF' // eventos do calendário
const DS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb']
const minutos = h => { const [a, b] = h.split(':').map(Number); return a * 60 + (b || 0) }

/** três dias a partir de `dia`: eventos do calendário e tarefas com hora, em minutos desde a meia-noite */
export function agenda (tarefas, eventos, dia) {
  return [0, 1, 2].map(n => {
    const d = addDays(dia, n)
    const ev = [
      ...eventos.filter(e => e.dia === d && !e.allDay).map(e => ({ i: e.ini, f: Math.max(e.fim, e.ini + 15), t: e.titulo, cor: AZUL })),
      ...tarefas.filter(t => !t.feito && ativa(t) && t.data === d && t.hora).map(t => ({ i: minutos(t.hora), f: Math.min(minutos(t.hora) + 45, 1440), t: t.titulo, cor: cor(t.area) }))
    ].sort((a, b) => a.i - b.i || a.f - b.f)
    return { data: d, nome: `${DS[new Date(d + 'T12:00').getDay()]} ${+d.slice(8)}`, todo: eventos.filter(e => e.dia === d && e.allDay).map(e => e.titulo).slice(0, 2), ev }
  })
}

const cor = a => (a ? areaInfo(a).cor : SEM_AREA)

/** eventos: [{dia, ini, fim, titulo, allDay}] do calendário */
export function resumo (d, eventos, agora) {
  const cal = isoDay(agora) // o dinheiro conta pelo dia do calendário
  const hoje = diaDe(agora) // tarefas e rotinas mudam às 2h
  const min = agora.getHours() * 60 + agora.getMinutes() + (hoje < cal ? 24 * 60 : 0)
  const all = reconcile(d.movimentos.map(r => ({ ...r }))).rows
  const rows = counted(all)

  const mes = monthOf(cal)
  const [y, m] = mes.split('-').map(Number)
  const antes = isoDay(new Date(y, m - 2, 1, 12)).slice(0, 7)
  const noMes = rows.filter(r => monthOf(r.data) === mes)
  const ateHoje = rows.filter(r => monthOf(r.data) === antes && r.data.slice(8) <= cal.slice(8))
  const contas = balanceContas(all, d.saldos, d.reais).filter(contaNoSaldo)
  const series = contas.map(c => ({ c, s: accountSeries(all, d.saldos, d.reais, c, addDays(cal, -7), cal) })).filter(x => x.s)
  const saldos7 = series.length ? series[0].s.map((_, i) => series.reduce((t, x) => t + x.s[i].v, 0)) : []

  const pd = porDia(rows, d.orcamentos, hoje)
  const diasMes = new Date(+hoje.slice(0, 4), +hoje.slice(5, 7), 0).getDate()
  const ctx = { tarefas: d.tarefas, rotinas: d.rotinas, feitos: d.feitos, rows, limiteDiaC: pd ? Math.round(pd.limite / diasMes) : 0 }
  const semana = semanaAneis(ctx, hoje).map(x => ({ dia: +x.d.slice(8), score: x.score, hoje: x.d === hoje }))

  const feitasHoje = new Set(d.feitos.filter(f => f.dia === hoje).map(f => f.rotina_id))
  const rotinas = d.rotinas.filter(r => rotinaHoje(r, hoje) && !feitasHoje.has(r.id))
  const abertas = d.tarefas.filter(t => !t.feito && ativa(t) && t.data && t.data <= hoje)
  const ativos = d.projetos.filter(p => !['entregue', 'arquivado'].includes(p.estado))
  const nx = aSeguir({ eventos: eventos.filter(e => e.dia === hoje), tarefas: d.tarefas, hoje, agoraMin: min })
  const vistas = new Set(nx.hoje.map(x => x.id).filter(Boolean))
  const areaDe = Object.fromEntries(d.tarefas.map(t => [t.id, t.area]))
  const seguir = [
    ...nx.hoje.map(x => ({ h: x.agora ? 'agora' : x.h, t: x.titulo, cor: cor(areaDe[x.id]) })),
    ...abertas.filter(t => !vistas.has(t.id))
      .sort((a, b) => b.data.localeCompare(a.data) || (b.prioridade || 0) - (a.prioridade || 0))
      .map(t => ({ h: t.data === hoje ? 'hoje' : `há ${diasEntre(t.data, hoje)} d`, t: t.titulo, cor: cor(t.area), atrasada: t.data < hoje })),
    ...rotinas.map(r => ({ h: 'rotina', t: r.titulo, cor: SEM_AREA })),
    ...prazos(d.tarefas, ativos, hoje, 7).filter(p => p.faltam > 0).map(p => ({ h: p.faltam === 1 ? 'amanhã' : `${p.faltam} dias`, t: p.titulo, cor: cor(p.area) }))
  ].slice(0, 6)

  return {
    data: `${+hoje.slice(8)} de ${MESES[+hoje.slice(5, 7) - 1]}`,
    gastoHoje: -rows.filter(r => r.data === cal && r.fluxo2 === 'gasto').reduce((s, r) => s + efeito(r), 0) || 0, // sem gastos dava -0
    gastoMes: summary(noMes).gasto,
    mes: cap(MESES[m - 1]),
    gastoAntes: ateHoje.length ? summary(ateHoje).gasto : null,
    mesAntes: MES[+antes.slice(5) - 1],
    saldo: series.length ? saldos7[7] : null,
    saldos7, // um por dia, de há uma semana até hoje
    contas: series.map(x => ({ nome: x.c, v: x.s[7].v })),
    score: semana.find(x => x.hoje)?.score ?? null,
    porFazer: abertas.length + rotinas.length,
    rotinas: rotinas.map(r => r.titulo),
    agenda: agenda(d.tarefas, eventos, cal),
    semana, seguir
  }
}
