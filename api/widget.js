// Dados para o widget do iPhone (Scriptable). Precisa da chave criada no site em Mais › Widget do iPhone.
import { SUPABASE_URL, SUPABASE_KEY } from '../src/lib/config.js'
import { parseICS, expand } from '../src/lib/ics.js'
import { toEventos } from '../src/lib/eventos.js'
import { resumo } from '../src/lib/widget.js'
import { lerCalendario } from './ics.js'

process.env.TZ = 'Europe/Lisbon' // o servidor corre em UTC e as contas usam a hora local

async function eventosDe (urls, agora) {
  const from = new Date(agora); from.setDate(from.getDate() - 1); from.setHours(0, 0, 0, 0)
  const to = new Date(from); to.setDate(to.getDate() + 4) // ontem (antes das 2h ainda é "hoje") até depois de amanhã
  // um calendário em baixo não pode deixar o widget sem o resto
  const r = await Promise.allSettled(urls.map(async u => toEventos(expand(parseICS(await lerCalendario(u, AbortSignal.timeout(5000))), from, to))))
  return r.flatMap(x => (x.status === 'fulfilled' ? x.value : []))
}

export default async function handler (req, res) {
  res.setHeader('Cache-Control', 'private, no-store')
  const chave = /^Bearer ([\w-]{43})$/.exec(req.headers.authorization || '')?.[1]
  if (!chave) return res.status(401).json({ erro: 'chave' })
  try {
    const r = await fetch(SUPABASE_URL + '/rest/v1/rpc/widget_dados', { method: 'POST', headers: { apikey: SUPABASE_KEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ p_chave: chave }) })
    if (!r.ok) return res.status(502).json({ erro: 'dados' })
    const d = await r.json()
    if (!d) return res.status(401).json({ erro: 'chave' })
    const agora = new Date()
    return res.status(200).json(resumo(d, await eventosDe(d.calendarios, agora), agora))
  } catch (e) { return res.status(502).json({ erro: 'dados' }) }
}
