// Saldo por conta, dia a dia. Âncoras: saldos dos extratos (abertura/fecho) e os saldos que escreves no site.
// Entre âncoras soma os movimentos: até ao fim do extrato usa só o extrato; depois usa os teus registos.
import { isoDay } from './format.js'
import { POUPANCAS, isPoupanca } from './parser.js'
import { DINHEIRO } from './model.js'

const addDays = (d, n) => { const x = new Date(d + 'T12:00'); x.setDate(x.getDate() + n); return isoDay(x) }
const belongs = (r, conta) => r.conta === conta || (conta === 'Santander' && r.conta === 'MB Way')
export const BAL_SKIP = new Set(['MB Way', 'Outra'])

const ordem = c => ['Santander', POUPANCAS.Santander, 'Revolut', POUPANCAS.Revolut].indexOf(c) + 1 || 9
export function balanceContas (all, saldos, reais) {
  const s = new Set([...saldos.map(x => x.conta), ...reais.map(x => x.conta)])
  for (const r of all) if (r.origem === 'extrato') s.add(r.conta)
  for (const [c, p] of Object.entries(POUPANCAS)) if (s.has(c)) s.add(p)
  return [...s].filter(c => c && !BAL_SKIP.has(c)).sort((a, b) => ordem(a) - ordem(b) || a.localeCompare(b))
}

/** o saldo das contas é só o que está à ordem: poupanças e dinheiro vivo mostram-se à parte */
export const contaNoSaldo = c => !isPoupanca(c) && c !== DINHEIRO

/** soma de várias contas num dia (índice da série). `faltam` = contas sem saldo escrito, `incluidas` = já somadas no extrato do Revolut */
export function somaContas (per, contas, i) {
  const faltam = [], incluidas = []; let v = null
  for (const c of contas) {
    const p = per[c]?.[i]
    if (!p) faltam.push(c); else if (p.incluida) incluidas.push(c); else v = (v || 0) + p.v
  }
  return { v, faltam, incluidas }
}

/** o extrato do Revolut já soma a poupança: vale até escreveres o saldo do Revolut depois do fim desse extrato */
export function revolutComPoupanca (saldos, reais, dia) {
  const fim = saldos.filter(s => s.conta === 'Revolut').reduce((m, s) => (s.fim > m ? s.fim : m), '')
  if (!fim || saldos.some(s => s.conta === POUPANCAS.Revolut)) return false
  return dia <= fim || !reais.some(x => { const d = isoDay(new Date(x.quando)); return x.conta === 'Revolut' && d > fim && d <= dia })
}

/** série de uma conta entre from e to (inclusive): [{d, v, fonte}] — v = saldo ao fim do dia */
export function accountSeries (all, saldos, reais, conta, from, to) {
  const st = saldos.filter(s => s.conta === conta)
  const fimExt = st.reduce((m, s) => (s.fim > m ? s.fim : m), '')
  const flow = {}
  for (const r of all) {
    if (!belongs(r, conta) || r.estado === 'no extrato') continue
    const ext = r.origem === 'extrato'
    if (r.data <= fimExt ? !ext : false) continue // dentro do extrato manda o extrato
    flow[r.data] = (flow[r.data] || 0) + r.valor_c
  }
  // âncoras: saldo ao fim do dia d
  const anc = []
  for (const s of st) { anc.push({ d: addDays(s.inicio, -1), v: s.abertura_c, fonte: 'extrato' }); anc.push({ d: s.fim, v: s.fecho_c, fonte: 'extrato' }) }
  // o saldo que escreves vale para o momento em que o escreves: o que registaste nesse dia depois disso soma-se
  const mine = all.filter(r => belongs(r, conta) && r.origem !== 'extrato' && r.estado !== 'no extrato')
  for (const x of reais.filter(x => x.conta === conta)) {
    const d = isoDay(new Date(x.quando))
    const depois = mine.reduce((t, r) => (r.data === d && r.criado && new Date(r.criado) > new Date(x.quando) ? t + r.valor_c : t), 0)
    anc.push({ d, v: Number(x.valor_c) + depois, fonte: 'tu', id: x.id, quando: x.quando })
  }
  // no mesmo dia, o que escreveste ganha ao extrato e o mais recente ganha
  anc.sort((a, b) => a.d.localeCompare(b.d) || (a.fonte === b.fonte ? (a.quando || '').localeCompare(b.quando || '') : a.fonte === 'tu' ? 1 : -1))
  const byDay = {}; for (const a of anc) byDay[a.d] = a
  const A = Object.values(byDay).sort((a, b) => a.d.localeCompare(b.d))
  if (!A.length) return null
  // o extrato do Revolut já soma a poupança: nesses dias ela não conta outra vez
  const noRevolut = d => conta === POUPANCAS.Revolut && !st.length && saldos.some(s => s.conta === 'Revolut' && d >= s.inicio && d <= s.fim)
  const out = []
  for (let d = from; d <= to; d = addDays(d, 1)) {
    if (noRevolut(d)) { out.push({ d, v: 0, ancora: null, estimado: false, incluida: true }); continue }
    let prev = null, next = null
    for (const a of A) { if (a.d <= d) prev = a; else { next = a; break } }
    let v
    if (prev) { v = prev.v; for (let x = addDays(prev.d, 1); x <= d; x = addDays(x, 1)) v += flow[x] || 0 } else { v = next.v; for (let x = addDays(d, 1); x <= next.d; x = addDays(x, 1)) v -= flow[x] || 0 }
    out.push({ d, v, ancora: byDay[d]?.fonte || null, estimado: !A.some(a => a.d >= d) })
  }
  return out
}

/** diferença entre o saldo que escreveste e o que as contas davam (movimentos que faltam registar) */
export function lastCheck (all, saldos, reais, conta) {
  const mine = reais.filter(x => x.conta === conta).sort((a, b) => a.quando.localeCompare(b.quando))
  const last = mine[mine.length - 1]; if (!last) return null
  const d = isoDay(new Date(last.quando))
  const others = reais.filter(x => x.id !== last.id)
  const s = accountSeries(all, saldos, others, conta, d, d)
  if (!s) return { last, diff: null }
  const depois = all.reduce((t, r) => (belongs(r, conta) && r.origem !== 'extrato' && r.estado !== 'no extrato' && r.data === d && r.criado && new Date(r.criado) > new Date(last.quando) ? t + r.valor_c : t), 0)
  return { last, diff: Number(last.valor_c) - (s[0].v - depois) }
}

export function totalSeries (series) {
  const S = series.filter(Boolean); if (!S.length) return []
  return S[0].map((p, i) => ({ d: p.d, v: S.reduce((t, s) => t + s[i].v, 0), ancora: S.some(s => s[i].ancora) ? 'x' : null, estimado: S.some(s => s[i].estimado) }))
}

// "1.234,56" | "-3,2" | "0" -> cêntimos (aceita 0 e negativos)
export function parseSaldo (v) {
  const s = String(v ?? '').replace(/\s|€/g, '').replace(/\.(?=\d{3}\b)/g, '').replace(',', '.')
  if (!/^-?\d+(\.\d{1,2})?$/.test(s)) return null
  return Math.round(Number(s) * 100)
}

// acertos: quando escreves o saldo e não bate com as minhas contas, fica guardado o dia e a diferença
// para rever no fim do mês (com os extratos das duas contas)
export function acertosPendentes (reais) {
  return reais
    .filter(x => x.estimado_c != null && !x.revisto_em && Number(x.valor_c) !== Number(x.estimado_c))
    .map(x => ({ ...x, diff: Number(x.valor_c) - Number(x.estimado_c), dia: isoDay(new Date(x.quando)) }))
    .sort((a, b) => a.quando.localeCompare(b.quando))
}

/** o alerta aparece nos últimos 3 dias do mês, ou logo se ficou algum de um mês que já acabou */
export function alertaFimMes (pend, hoje) {
  if (!pend.length) return false
  const [y, m] = hoje.split('-').map(Number)
  const ultimo = new Date(y, m, 0).getDate()
  return +hoje.slice(8, 10) >= ultimo - 2 || pend.some(p => p.dia.slice(0, 7) < hoje.slice(0, 7))
}
