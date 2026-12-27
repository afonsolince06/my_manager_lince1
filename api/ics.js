// Vai buscar o calendário (link .ics de subscrição do iCloud, Google ou Outlook) para o site o poder ler.
// O browser não o consegue buscar diretamente (CORS). Só aceita estes servidores. Usa POST para o link não ficar nos registos.
const OK = /(^|\.)icloud\.com$|^calendar\.google\.com$|^www\.google\.com$|(^|\.)outlook\.(live|office365|office)\.com$/
const erro = (status, msg) => Object.assign(new Error(msg), { status })

/** também usado pelo widget (api/widget.js) */
export async function lerCalendario (link, signal) {
  let u; try { u = new URL(String(link || '').trim().replace(/^webcal:\/\//i, 'https://')) } catch { throw erro(400, 'link inválido') }
  if (u.protocol !== 'https:' || !OK.test(u.hostname)) throw erro(400, 'só aceito links do iCloud, Google ou Outlook')
  const r = await fetch(u, { redirect: 'follow', signal, headers: { 'User-Agent': 'calendario-pessoal' } })
  if (!r.ok) throw erro(502, 'o calendário respondeu ' + r.status)
  const t = await r.text()
  if (!t.includes('BEGIN:VCALENDAR')) throw erro(502, 'o link não é um calendário')
  return t
}

export default async function handler (req, res) {
  if (req.method !== 'POST') return res.status(405).send('POST')
  let body = req.body
  if (typeof body === 'string') { try { body = JSON.parse(body) } catch { body = {} } }
  try {
    const t = await lerCalendario(body?.url)
    res.setHeader('Content-Type', 'text/calendar; charset=utf-8')
    res.setHeader('Cache-Control', 'private, no-store')
    return res.status(200).send(t)
  } catch (e) { return res.status(e.status || 502).send(e.status ? e.message : 'não consegui ler o calendário') }
}
