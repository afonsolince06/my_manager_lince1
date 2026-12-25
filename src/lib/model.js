import { cat, fluxoOf, isPorConta } from './categories.js'
import { monthOf } from './format.js'
import { isPoupanca, arrow } from './parser.js'

// efeito real de um movimento (o finlab guarda em impacto_c a parte já devolvida/partilhada)
export const efeito = r => (r.impacto_c ?? r.valor_c)

export const MARGEM = 5 // dias que o banco pode demorar a lançar
// Marca registos que já aparecem no extrato (mesmo valor, de 1 dia antes a 5 depois, porque ao fim de semana e feriados o banco só lança no dia útil seguinte): não contam duas vezes.
export function reconcile (rows) {
  const ext = rows.filter(r => r.origem === 'extrato')
  const end = ext.reduce((m, r) => (r.data > m ? r.data : m), '')
  const used = new Set(rows.filter(r => r.liga_a).map(r => r.liga_a))
  // uma poupança só se compara com um extrato dela: o do Revolut não diz de que lado está cada movimento
  const lado = c => (isPoupanca(c) ? c : '')
  const fim = r => (lado(r.conta) ? ext.reduce((m, e) => (e.conta === r.conta && e.data > m ? e.data : m), '') : end)
  const dayDiff = (a, b) => (new Date(a + 'T00:00') - new Date(b + 'T00:00')) / 864e5
  for (const r of rows) {
    r.fluxo2 = fluxoOf(r.categoria)
    if (r.origem === 'extrato') { r.estado = 'extrato'; continue }
    // o dinheiro vivo nunca aparece num extrato: não se compara, para um gasto em notas não desaparecer por ter o valor de outro
    if (r.conta === DINHEIRO && !r.liga_a) { r.par = null; r.estado = r.confirmado ? 'confirmado' : 'por confirmar'; continue }
    let m = r.liga_a ? ext.find(e => e.id === r.liga_a) : null
    if (!m && r.data <= fim(r)) {
      // com vários do mesmo valor, fica o de data mais próxima
      for (const e of ext) {
        const d = dayDiff(e.data, r.data)
        if (used.has(e.id) || lado(e.conta) !== lado(r.conta) || e.valor_c !== r.valor_c || d < -1 || d > MARGEM) continue
        if (!m || Math.abs(d) < Math.abs(dayDiff(m.data, r.data))) m = e
      }
      if (m) used.add(m.id)
    }
    r.par = m || null
    r.estado = m ? 'no extrato' : r.data <= fim(r) ? 'sem par' : (r.confirmado ? 'confirmado' : 'por confirmar')
  }
  return { rows, fimExtrato: end }
}
export const DINHEIRO = 'Dinheiro'
/** entre contas que fica fora da lista de Movimentos. Em Todas só aparece o que entra ou sai do dinheiro vivo (ex.: levantamentos);
 *  com uma conta escolhida aparece tudo o que entrou ou saiu dela, menos o vaivém do pocket que vem no extrato */
export const escondido = (r, { filtro = '', categoria = '', conta = '' } = {}) =>
  r.fluxo2 === 'interno' && filtro !== 'interno' && categoria !== r.categoria && !(conta ? r.subcategoria !== 'Pocket' : r.conta === DINHEIRO && !filtro)

/** a outra metade de um movimento entre contas registado no site (saída numa conta, entrada na outra) */
export function parDe (r, all) {
  if (r.origem === 'extrato' || fluxoOf(r.categoria) !== 'interno') return null
  const longe = x => Math.abs(new Date(x.criado || 0) - new Date(r.criado || 0)) // as duas metades são gravadas ao mesmo tempo
  let p = null
  for (const x of all) {
    if (x.id === r.id || x.origem === 'extrato' || x.categoria !== r.categoria || x.data !== r.data || x.valor_c !== -r.valor_c || x.conta === r.conta || (x.texto_original || '') !== (r.texto_original || '')) continue
    if (!p || longe(x) < longe(p)) p = x
  }
  return p
}
/** vendo todas as contas, as duas metades são um só movimento sem sinal (nem ganho nem gasto): neutro = "Santander → Dinheiro" */
export function juntarPares (rows, all) {
  const ids = new Set(rows.map(r => r.id))
  return rows.flatMap(r => {
    const p = parDe(r, all)
    if (!p) return [r]
    if (r.valor_c > 0 && ids.has(p.id)) return []
    return [{ ...r, neutro: r.valor_c < 0 ? arrow(r.conta, p.conta) : arrow(p.conta, r.conta) }]
  })
}

// movimentos que contam nos totais (os registos já cobertos pelo extrato ficam de fora)
export const counted = rows => rows.filter(r => r.estado !== 'no extrato')

export function months (rows) {
  return [...new Set(rows.map(r => monthOf(r.data)))].sort().reverse()
}
export const sum = (R, f = () => true, k = efeito) => R.reduce((s, r) => (f(r) ? s + k(r) : s), 0)

export function summary (R) {
  const gastos = R.filter(r => r.fluxo2 === 'gasto')
  const byCat = {}
  for (const r of gastos) { (byCat[r.categoria] ||= { id: r.categoria, v: 0, R: [] }); byCat[r.categoria].v -= efeito(r); byCat[r.categoria].R.push(r) }
  const cats = Object.values(byCat).filter(c => c.v > 0).sort((a, b) => b.v - a.v)
  const apostas = R.filter(r => r.fluxo2 === 'apostas')
  const amigos = R.filter(r => r.fluxo2 === 'amigos')
  return {
    gasto: -sum(gastos),
    entrou: sum(R, r => r.fluxo2 === 'receitas' && r.valor_c > 0, r => r.valor_c),
    apostas: sum(apostas, undefined, r => r.valor_c),
    apostasDep: -sum(apostas, r => r.valor_c < 0, r => r.valor_c),
    apostasLev: sum(apostas, r => r.valor_c > 0, r => r.valor_c),
    amigos: sum(amigos, undefined, r => r.valor_c),
    // dinheiro de amigos que passou pelas tuas apostas (já está incluído em "apostas")
    apostasAmigos: sum(apostas, isPorConta, r => r.valor_c),
    apostasAmigosN: apostas.filter(isPorConta).length,
    amigosN: amigos.length,
    cats
  }
}
export function bySub (R) {
  const m = {}
  for (const r of R) { const k = r.subcategoria || 'Sem subcategoria'; (m[k] ||= { k, v: 0, n: 0 }); m[k].v -= efeito(r); m[k].n++ }
  return Object.values(m).sort((a, b) => b.v - a.v)
}
export function people (R) {
  const m = {}
  for (const r of R) {
    if (!r.pessoa) continue
    const o = (m[r.pessoa] ||= { nome: r.pessoa, env: 0, rec: 0, R: [] })
    if (r.valor_c < 0) o.env -= r.valor_c; else o.rec += r.valor_c
    o.R.push(r)
  }
  return Object.values(m).sort((a, b) => (b.env + b.rec) - (a.env + a.rec))
}
export { cat }

// apostas feitas por conta de amigos: quanto cada um te mandou e quanto lhe pagaste
export function porConta (R) {
  const m = {}
  for (const r of R) {
    if (!isPorConta(r)) continue
    const k = r.pessoa || 'Sem nome'
    const o = (m[k] ||= { nome: k, mandou: 0, pagaste: 0, R: [] })
    if (r.valor_c > 0) o.mandou += r.valor_c; else o.pagaste -= r.valor_c
    o.R.push(r)
  }
  return Object.values(m).sort((a, b) => b.R[b.R.length - 1].data.localeCompare(a.R[a.R.length - 1].data))
}
