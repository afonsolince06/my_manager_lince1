// Percebe datas e horas escritas numa tarefa: "Dentista amanhã às 15h30", "Entregar relatório sexta", "Reunião dia 5 às 10h".
import { isoDay, norm } from './format.js'

const maisDias = (d, n) => { const x = new Date(d + 'T12:00'); x.setDate(x.getDate() + n); return isoDay(x) }
const SEM = ['domingo', 'segunda', 'terca', 'quarta', 'quinta', 'sexta', 'sabado']
const MES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez']
const FIM = '(?=\\s|$|[,.])'
const dataCerta = (y, m, d) => { const x = new Date(y, m, d, 12); return x.getMonth() === m && x.getDate() === d ? isoDay(x) : null }
// dia e mês sem ano: a próxima vez que calha
function proxima (hoje, m, d) { const y = +hoje.slice(0, 4); const a = dataCerta(y, m, d); return a && a >= hoje ? a : dataCerta(y + 1, m, d) }

/** separa o texto da tarefa da data e da hora. Só devolve data/hora se as encontrar. */
export function lerTarefa (txt, hoje) {
  let t = ' ' + String(txt || '').trim() + ' '
  const o = {}
  const tira = (re, f) => { const m = t.match(re); if (!m) return false; const v = f(m); if (v == null) return false; t = t.slice(0, m.index) + ' ' + t.slice(m.index + m[0].length); return v }
  const hm = (h, m = 0) => (+h < 24 && +m < 60 ? `${String(+h).padStart(2, '0')}:${String(+m).padStart(2, '0')}` : null)

  // horas: "às 15", "às 15h30", "15:30", "15h30" em qualquer sítio; "15h" sozinho só no fim ("ler 2h de matéria" não é uma hora)
  o.hora = tira(new RegExp(`\\s(?:às|as|pelas|à|a partir das)\\s+(\\d{1,2})(?:\\s*[h:]\\s*(\\d{2})?)?(?:oras)?${FIM}`, 'i'), m => hm(m[1], m[2])) ||
    tira(new RegExp(`\\s(\\d{1,2})[h:](\\d{2})${FIM}`, 'i'), m => hm(m[1], m[2])) ||
    tira(/\s(\d{1,2})h\s*$/i, m => hm(m[1])) || undefined

  o.data = tira(new RegExp(`\\s(?:para\\s+)?depois de amanh[ãa]${FIM}`, 'i'), () => maisDias(hoje, 2)) ||
    tira(new RegExp(`\\s(?:para\\s+)?amanh[ãa]${FIM}`, 'i'), () => maisDias(hoje, 1)) ||
    tira(new RegExp(`\\s(?:para\\s+)?hoje${FIM}`, 'i'), () => hoje) ||
    tira(new RegExp(`\\s(?:(?:no|para|até|para o|até ao)\\s+)?(?:dia\\s+)?(\\d{1,2})\\s+de\\s+([a-zç]{3,9})${FIM}`, 'i'), m => { const i = MES.indexOf(norm(m[2]).slice(0, 3)); return i < 0 ? null : proxima(hoje, i, +m[1]) }) ||
    tira(new RegExp(`\\s(?:(?:no|para|até|para o|até ao)\\s+)?(?:dia\\s+)(\\d{1,2})${FIM}`, 'i'), m => { for (let k = 0; k < 12; k++) { const x = new Date(+hoje.slice(0, 4), +hoje.slice(5, 7) - 1 + k, 1, 12); const d = dataCerta(x.getFullYear(), x.getMonth(), +m[1]); if (d && d >= hoje) return d } return null }) ||
    tira(new RegExp(`\\s(?:(?:no|para|até|em)\\s+)?(\\d{1,2})/(\\d{1,2})${FIM}`, 'i'), m => proxima(hoje, +m[2] - 1, +m[1])) ||
    // "segunda" também quer dizer "2.ª": só é dia com "-feira", com "na/no/até/para/próxima" antes ou no fim da frase
    diaSemana() || undefined

  function diaSemana () {
    const n = 'domingo|segunda|ter[çc]a|quarta|quinta|sexta|s[áa]bado'
    const f = m => { const i = SEM.indexOf(norm(m[1])); const h = new Date(hoje + 'T12:00').getDay(); return maisDias(hoje, ((i - h + 6) % 7) + 1) }
    return tira(new RegExp(`\\s(?:(?:na|no|até|para|esta|este|próxim[ao]|até à|para a)\\s+)?(${n})-feira${FIM}`, 'i'), f) ||
      tira(new RegExp(`\\s(?:na|no|até|para|próxim[ao]|até à|para a)\\s+(${n})\\s*[,.]?${FIM}`, 'i'), f) ||
      tira(new RegExp(`\\s(${n})\\s*$`, 'i'), f)
  }
  const titulo = t.replace(/\s+/g, ' ').replace(/\s+([,.])/g, '$1').trim().replace(/[,\s]+$/, '')
  for (const k of ['data', 'hora']) if (!o[k]) delete o[k]
  // se só ficou a data ("amanhã"), não há tarefa: devolve o texto tal como estava
  return titulo ? { titulo, ...o } : { titulo: String(txt || '').trim() }
}
