// Notas simples: linhas "- [ ] coisa" / "- [x] coisa" são checklist; "# Título" é cabeçalho.
export function parseNote (txt = '') {
  return txt.split('\n').map((l, i) => {
    const m = l.match(/^\s*[-*]\s*\[( |x|X)\]\s?(.*)$/)
    if (m) return { i, t: 'check', ok: m[1] !== ' ', txt: m[2] }
    const h = l.match(/^\s*#{1,3}\s+(.*)$/)
    if (h) return { i, t: 'h', txt: h[1] }
    const li = l.match(/^\s*[-*]\s+(.*)$/)
    if (li) return { i, t: 'li', txt: li[1] }
    return { i, t: l.trim() ? 'p' : 'br', txt: l }
  })
}
export function toggleLine (txt, i) {
  const ls = txt.split('\n')
  ls[i] = ls[i].replace(/\[( |x|X)\]/, m => (m === '[ ]' ? '[x]' : '[ ]'))
  return ls.join('\n')
}
export function checkCount (txt = '') {
  const c = parseNote(txt).filter(x => x.t === 'check')
  return { feitas: c.filter(x => x.ok).length, total: c.length }
}
