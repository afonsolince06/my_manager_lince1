// Vai buscar o calendário (link .ics de subscrição do iCloud, Google ou Outlook) para o site o poder ler.
// O browser não o consegue buscar diretamente (CORS). Só aceita estes servidores. Usa POST para o link não ficar nos registos.
const OK = /(^|\.)icloud\.com$|^calendar\.google\.com$|^www\.google\.com$|(^|\.)outlook\.(live|office365|office)\.com$/

export default async function handler (req, res) {
  if (req.method !== 'POST') return res.status(405).send('POST')
  let body = req.body
  if (typeof body === 'string') { try { body = JSON.parse(body) } catch { body = {} } }
  const raw = String(body?.url || '').trim().replace(/^webcal:\/\//i, 'https://')
  let u; try { u = new URL(raw) } catch { return res.status(400).send('link inválido') }
  if (u.protocol !== 'https:' || !OK.test(u.hostname)) return res.status(400).send('só aceito links do iCloud, Google ou Outlook')
  try {
    const r = await fetch(u, { redirect: 'follow', headers: { 'User-Agent': 'calendario-pessoal' } })
    if (!r.ok) return res.status(502).send('o calendário respondeu ' + r.status)
    const t = await r.text()
    if (!t.includes('BEGIN:VCALENDAR')) return res.status(502).send('o link não é um calendário')
    res.setHeader('Content-Type', 'text/calendar; charset=utf-8')
    res.setHeader('Cache-Control', 'private, no-store')
    return res.status(200).send(t)
  } catch (e) { return res.status(502).send('não consegui ler o calendário') }
}
