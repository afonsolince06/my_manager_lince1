// Gastos que se repetem, para registar outra vez com um toque, e movimentos para exportar.
import { norm, isoDay, byDateDesc } from './format.js'

/** os gastos mais repetidos nos últimos dias, com o valor e a conta da última vez */
export function frequentes (rows, hoje, { dias = 60, n = 6 } = {}) {
  const de = new Date(hoje + 'T12:00'); de.setDate(de.getDate() - dias); const desde = isoDay(de)
  const m = {}
  for (const r of [...rows].sort(byDateDesc)) {
    if (r.fluxo2 !== 'gasto' || r.valor_c >= 0 || r.pessoa || r.estado === 'no extrato' || r.data < desde || r.data > hoje) continue
    const k = norm(r.descricao).trim(); if (!k) continue
    const x = (m[k] ||= { k, desc: r.descricao, v: -r.valor_c, cat: r.categoria, sub: r.subcategoria || '', conta: r.conta, ultima: r.data, n: 0 })
    x.n++
  }
  return Object.values(m).filter(x => x.n > 1).sort((a, b) => b.n - a.n || b.ultima.localeCompare(a.ultima)).slice(0, n)
}

/** movimentos em CSV para o Excel (separador ; e vírgula nos cêntimos, como o Excel em português espera) */
export function paraCSV (rows) {
  // um texto que comece por = + - @ seria lido como fórmula: leva um apóstrofo
  const txt = s => { const v = String(s ?? '').replace(/\s+/g, ' ').trim(); return '"' + (/^[=+\-@]/.test(v) ? "'" + v : v).replace(/"/g, '""') + '"' }
  const L = [...rows].sort(byDateDesc).map(r => [r.data, txt(r.descricao), (r.valor_c / 100).toFixed(2).replace('.', ','), txt(r.categoria), txt(r.subcategoria), txt(r.pessoa), txt(r.conta), txt(r.nota)].join(';'))
  return '\ufeff' + ['Data;Descrição;Valor;Categoria;Subcategoria;Pessoa;Conta;Nota', ...L].join('\r\n') + '\r\n'
}
