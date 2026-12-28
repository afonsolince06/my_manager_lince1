// Movimentos por dia (barras do mês) e rotinas dia a dia.
import { efeito } from './model.js'
import { isoDay } from './format.js'

const maisDias = (d, n) => { const x = new Date(d + 'T12:00'); x.setDate(x.getDate() + n); return isoDay(x) }
const conta = r => r.estado !== 'no extrato' && !r.neutro

/** o que cada barra mede, conforme o filtro dos Movimentos: gastos, entradas ou saídas */
export const medida = (f = '') => (f === 'in' || f === 'receitas') ? 'entradas' : (f === '' || f === 'gasto') ? 'gastos' : 'saídas'
export function valorDia (r, f = '') {
  if (!conta(r)) return 0
  const m = medida(f)
  if (m === 'gastos') return r.fluxo2 === 'gasto' ? -efeito(r) : 0
  return m === 'entradas' ? Math.max(0, r.valor_c) : Math.max(0, -r.valor_c)
}
/** um valor por cada dia do mês (AAAA-MM), do dia 1 ao último */
export function porDiaDoMes (rows, mes, f = '') {
  const [y, m] = mes.split('-').map(Number)
  const out = Array.from({ length: new Date(y, m, 0).getDate() }, (_, i) => ({ d: `${mes}-${String(i + 1).padStart(2, '0')}`, v: 0, n: 0 }))
  for (const r of rows) {
    if (r.data.slice(0, 7) !== mes) continue
    const v = valorDia(r, f); if (!v) continue
    const x = out[+r.data.slice(8, 10) - 1]; x.v += v; x.n++
  }
  return out
}

/** últimos n dias de uma rotina: 'feita', 'falhada', 'hoje' (ainda por fazer) ou 'livre' (não era dia dela) */
export function historico (r, feitos, hoje, n = 7) {
  const feito = new Set(feitos.filter(f => f.rotina_id === r.id).map(f => f.dia))
  return Array.from({ length: n }, (_, i) => {
    const d = maisDias(hoje, i - n + 1)
    const marcada = r.desde <= d && r.dias.includes(new Date(d + 'T12:00').getDay())
    return { d, e: feito.has(d) ? 'feita' : !marcada ? 'livre' : d === hoje ? 'hoje' : 'falhada' }
  })
}
/** vezes seguidas que a rotina foi feita, saltando os dias em que não calha (hoje por fazer não quebra) */
export function seguidas (r, feitos, hoje) {
  let n = 0
  for (const x of historico(r, feitos, hoje, 120).reverse()) { if (x.e === 'feita') n++; else if (x.e === 'falhada') break }
  return n
}

/** um total por mês, do mais antigo para o mais recente (meses = lista AAAA-MM) */
export function porMes (rows, meses, f = '') {
  const out = Object.fromEntries([...meses].sort().map(m => [m, { m, v: 0, n: 0 }]))
  for (const r of rows) { const x = out[r.data.slice(0, 7)]; if (!x) continue; const v = valorDia(r, f); if (v) { x.v += v; x.n++ } }
  return Object.values(out)
}
/** quanto vais gastar até ao fim do mês se continuares ao mesmo ritmo. As subscrições já pagas não se repetem.
 *  null nos primeiros dias (o ritmo ainda não diz nada), no último dia e nos outros meses */
export function previsao (rows, mes, hoje) {
  if (hoje.slice(0, 7) !== mes) return null
  const [y, m] = mes.split('-').map(Number); const dias = new Date(y, m, 0).getDate(), d = +hoje.slice(8, 10)
  if (d < 7 || d >= dias) return null
  let gasto = 0, fixo = 0
  for (const r of rows) { if (r.data.slice(0, 7) !== mes) continue; const v = valorDia(r); gasto += v; if (r.categoria === 'Subscrições') fixo += v }
  if (gasto <= 0) return null
  const ritmo = Math.max(0, gasto - fixo) / d
  return { total: Math.round(gasto + ritmo * (dias - d)), ritmo: Math.round(ritmo), faltam: dias - d }
}
