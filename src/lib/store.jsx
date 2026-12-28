import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { supa } from './supabase.js'
import { reconcile, months as monthsOf, DINHEIRO } from './model.js'
import { monthOf, today, cents, byDateDesc } from './format.js'
import { parse } from './parser.js'
import { fluxoOf } from './categories.js'

const Ctx = createContext(null)
export const useData = () => useContext(Ctx)
const ls = { get: (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v) } catch { return d } }, set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch {} } }
export { ls }

export const FLUXO = { gasto: 'Despesa Real', apostas: 'Apostas / Jogo', amigos: 'Acerto / Grupo', interno: 'Poupança', receitas: 'Receita Real' }
// converte o que o assistente percebeu numa linha da tabela movimentos
export function toRow (o, origem = 'registo', texto = '') {
  const c = cents(o.val)
  return {
    data: o.d || today(), conta: o.acc || 'Outra', descricao: (o.desc || '').slice(0, 80), valor_c: o.io === 'in' ? c : -c,
    categoria: o.cat || 'Outros / Por Rever', subcategoria: o.sub || '', pessoa: (o.who || '').slice(0, 40),
    fluxo: FLUXO[fluxoOf(o.cat)] || 'Despesa Real', origem, texto_original: texto.slice(0, 300), confirmado: origem === 'registo'
  }
}

export function DataProvider ({ children }) {
  const [rows, setRows] = useState(null)
  const [saldos, setSaldos] = useState([])
  const [reais, setReais] = useState([])
  const [orc, setOrc] = useState([])
  const [tarefas, setTarefas] = useState([])
  const [rotinas, setRotinas] = useState([])
  const [feitos, setFeitos] = useState([])
  const [prefs, setPrefs] = useState({})
  const [recompensas, setRecompensas] = useState([])
  const [resgates, setResgates] = useState([])
  const [correcoes, setCorrecoes] = useState([])
  const [sono, setSono] = useState([])
  const [projetos, setProjetos] = useState([])
  const [notas, setNotas] = useState([])
  const [area, setAreaRaw] = useState(() => ls.get('area', ''))
  const setArea = a => { setAreaRaw(a); ls.set('area', a) }
  const [inboxWait, setInboxWait] = useState([])
  const [error, setError] = useState('')
  const [month, setMonthRaw] = useState(() => ls.get('mes', ''))
  const [conta, setContaRaw] = useState(() => ls.get('conta', ''))
  const setMonth = m => { setMonthRaw(m); ls.set('mes', m) }
  const setConta = c => { setContaRaw(c); ls.set('conta', c) }

  const load = useCallback(async () => {
    const all = []
    for (let from = 0; ; from += 1000) {
      const { data, error } = await supa.from('movimentos').select('*').order('data', { ascending: false }).order('id', { ascending: false }).range(from, from + 999)
      if (error) { setError(error.message); return }
      all.push(...data); if (data.length < 1000) break
    }
    const [s, c, sr, o] = await Promise.all([supa.from('saldos').select('*'), supa.from('correcoes').select('*'), supa.from('saldos_reais').select('*').order('quando'), supa.from('orcamentos').select('*').order('id')])
    setSaldos(s.data || []); setCorrecoes(c.data || []); setReais(sr.data || []); setOrc(o.data || [])
    const since = new Date(); since.setDate(since.getDate() - 120)
    const [t, r, f, pf, rc, rg] = await Promise.all([supa.from('tarefas').select('*').order('id'), supa.from('rotinas').select('*').order('id'), supa.from('rotina_feitos').select('*').gte('dia', since.toISOString().slice(0, 10)), supa.from('preferencias').select('*'), supa.from('recompensas').select('*').order('custo'), supa.from('resgates').select('*').order('quando')])
    const sinceS = new Date(); sinceS.setDate(sinceS.getDate() - 400)
    const sn = await supa.from('sono').select('*').gte('dia', sinceS.toISOString().slice(0, 10)).order('dia')
    const [pj, nt] = await Promise.all([supa.from('projetos').select('*').order('id'), supa.from('notas').select('*').order('editado', { ascending: false })])
    setProjetos(pj.data || []); setNotas(nt.data || [])
    setSono(sn.data || []) // se a tabela ainda não existir, fica vazio e o resto do site funciona
    setTarefas(t.data || []); setRotinas(r.data || []); setFeitos(f.data || []); setPrefs(Object.fromEntries((pf.data || []).map(x => [x.chave, x.valor]))); setRecompensas(rc.data || []); setResgates(rg.data || [])
    setRows(all) // por último: o ecrã só aparece com tudo carregado (o jogo não vê dados a meio)
  }, [])

  // caixa do atalho do iPhone: o que chega com valor entra logo (por confirmar); sem valor fica à espera
  const importInbox = useCallback(async (pessoas, corr) => {
    const { data, error } = await supa.from('registos_inbox').select('*').eq('processado', false).order('id').limit(50)
    if (error || !data?.length) return 0
    const done = [], add = [], wait = []
    for (const r of data) {
      const txt = [r.comerciante, r.valor, r.texto, r.conta].filter(Boolean).join(' ').trim()
      if (!txt) { done.push(r.id); continue }
      const o = parse(txt, { pessoas, correcoes: corr }, new Date(r.criado))
      if (r.valor && !o.val) o.val = String(r.valor).replace(/[^\d,.]/g, '')
      if (cents(o.val)) { add.push({ ...toRow(o, 'atalho', txt), confirmado: false }); done.push(r.id) } else wait.push({ id: r.id, texto: txt, o })
    }
    if (add.length) await supa.from('movimentos').insert(add)
    if (done.length) await supa.from('registos_inbox').update({ processado: true }).in('id', done)
    setInboxWait(wait)
    if (add.length) await load()
    return add.length
  }, [load])

  useEffect(() => { load() }, [load])

  const api = useMemo(() => {
    // sempre do dia mais recente para o mais antigo (registos novos ou com a data mudada não ficam fora do sítio)
    const rec = rows ? reconcile(rows.map(r => ({ ...r })).sort(byDateDesc)) : { rows: [], fimExtrato: '' }
    const ms = monthsOf(rec.rows)
    const cur = monthOf(today())
    const mList = ms.includes(cur) ? ms : [cur, ...ms]
    const m = mList.includes(month) ? month : mList[0]
    const pessoas = [...new Set(rec.rows.map(r => r.pessoa).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'pt'))
    const contas = [...new Set(rec.rows.filter(r => r.origem === 'extrato').map(r => r.conta))].filter(Boolean).sort((a, b) => (a === 'Santander' ? -1 : b === 'Santander' ? 1 : a.localeCompare(b)))
    if (rec.rows.some(r => r.conta === DINHEIRO) && !contas.includes(DINHEIRO)) contas.push(DINHEIRO) // não tem extrato, vem dos registos
    const inConta = r => !conta || r.conta === conta || (conta === 'Santander' && r.conta === 'MB Way') // o MB Way sai do Santander
    const doMes = rec.rows.filter(r => monthOf(r.data) === m && inConta(r))
    const pm = (() => { const [y, mm] = m.split('-').map(Number); const d = new Date(y, mm - 2, 1); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}` })()
    const mesAnterior = rec.rows.filter(r => monthOf(r.data) === pm && inConta(r))
    return {
      loading: rows === null, error, all: rec.rows, fimExtrato: rec.fimExtrato, months: mList, month: m, setMonth, conta, setConta, contas, pessoas,
      doMes, mesAnterior, mesAnteriorK: pm, orcamentos: orc, tarefas, rotinas, feitos, prefs, recompensas, resgates, sono, saldos, reais, correcoes, inboxWait, setInboxWait, reload: load, naConta: inConta, projetos, notas, area, setArea,
      importInbox: () => importInbox(pessoas, correcoes),
      async add (row) { const { data, error } = await supa.from('movimentos').insert(row).select().single(); if (error) throw error; setRows(rs => [data, ...rs]); return data },
      async update (id, patch) { const { data, error } = await supa.from('movimentos').update({ ...patch, editado: new Date().toISOString() }).eq('id', id).select().single(); if (error) throw error; setRows(rs => rs.map(r => (r.id === id ? data : r))); return data },
      async updateMany (ids, patch) { const { error } = await supa.from('movimentos').update({ ...patch, editado: new Date().toISOString() }).in('id', ids); if (error) throw error; setRows(rs => rs.map(r => (ids.includes(r.id) ? { ...r, ...patch } : r))) },
      async remove (id) { const { error } = await supa.from('movimentos').delete().eq('id', id); if (error) throw error; setRows(rs => rs.filter(r => r.id !== id)) },
      async learn (c) { if (!c.de) return; await supa.from('correcoes').upsert({ ...c, quando: new Date().toISOString() }); setCorrecoes(cs => [c, ...cs.filter(x => x.de !== c.de)]) },
      async addSaldo (conta, valor_c, estimado_c = null) { const { data, error } = await supa.from('saldos_reais').insert({ conta, valor_c, estimado_c }).select().single(); if (error) throw error; setReais(rs => [...rs, data]); return data },
      async marcarRevisto (id) { const revisto_em = new Date().toISOString(); const { error } = await supa.from('saldos_reais').update({ revisto_em }).eq('id', id); if (error) throw error; setReais(rs => rs.map(r => (r.id === id ? { ...r, revisto_em } : r))) },
      async removeSaldo (id) { const { error } = await supa.from('saldos_reais').delete().eq('id', id); if (error) throw error; setReais(rs => rs.filter(r => r.id !== id)) },
      async saveBudget (b) { const { data, error } = await supa.from('orcamentos').upsert(b, { onConflict: 'categoria,subcategoria' }).select().single(); if (error) throw error; setOrc(os => [...os.filter(x => x.id !== data.id), data]); return data },
      async removeBudget (id) { const { error } = await supa.from('orcamentos').delete().eq('id', id); if (error) throw error; setOrc(os => os.filter(x => x.id !== id)) },
      async addTarefa (t) { const { data, error } = await supa.from('tarefas').insert(t).select().single(); if (error) throw error; setTarefas(ts => [...ts, data]); return data },
      async updateTarefa (id, p) { const { data, error } = await supa.from('tarefas').update(p).eq('id', id).select().single(); if (error) throw error; setTarefas(ts => ts.map(t => (t.id === id ? data : t))); return data },
      async removeTarefa (id) { const { error } = await supa.from('tarefas').delete().eq('id', id); if (error) throw error; setTarefas(ts => ts.filter(t => t.id !== id)) },
      async addRotina (r) { const { data, error } = await supa.from('rotinas').insert(r).select().single(); if (error) throw error; setRotinas(rs => [...rs, data]); return data },
      async updateRotina (id, p) { const { data, error } = await supa.from('rotinas').update(p).eq('id', id).select().single(); if (error) throw error; setRotinas(rs => rs.map(r => (r.id === id ? data : r))); return data },
      async toggleRotina (id, dia, on) {
        if (on) { const { error } = await supa.from('rotina_feitos').insert({ rotina_id: id, dia }); if (error && error.code !== '23505') throw error; setFeitos(fs => [...fs.filter(f => !(f.rotina_id === id && f.dia === dia)), { rotina_id: id, dia }]) } else { const { error } = await supa.from('rotina_feitos').delete().eq('rotina_id', id).eq('dia', dia); if (error) throw error; setFeitos(fs => fs.filter(f => !(f.rotina_id === id && f.dia === dia))) }
      },
      async saveSono (r) { const { data, error } = await supa.from('sono').upsert({ ...r, editado: new Date().toISOString() }, { onConflict: 'dia' }).select().single(); if (error) throw error; setSono(ss => [...ss.filter(x => x.dia !== data.dia), data].sort((a, b) => a.dia.localeCompare(b.dia))); return data },
      async removeSono (dia) { const { error } = await supa.from('sono').delete().eq('dia', dia); if (error) throw error; setSono(ss => ss.filter(x => x.dia !== dia)) },
      async setPref (chave, valor) { const { error } = await supa.from('preferencias').upsert({ chave, valor }); if (error) throw error; setPrefs(p => ({ ...p, [chave]: valor })) },
      async addRecompensa (r) { const { data, error } = await supa.from('recompensas').insert(r).select().single(); if (error) throw error; setRecompensas(rs => [...rs, data].sort((a, b) => a.custo - b.custo)); return data },
      async tirarRecompensa (id) { const { error } = await supa.from('recompensas').update({ ativo: false }).eq('id', id); if (error) throw error; setRecompensas(rs => rs.map(r => (r.id === id ? { ...r, ativo: false } : r))) },
      async resgatar (r) { const { data, error } = await supa.from('resgates').insert({ recompensa_id: r.id, titulo: r.titulo, custo: r.custo }).select().single(); if (error) throw error; setResgates(rs => [...rs, data]); return data },
      async addProjeto (p) { const { data, error } = await supa.from('projetos').insert(p).select().single(); if (error) throw error; setProjetos(ps => [...ps, data]); return data },
      async updateProjeto (id, p) { const { data, error } = await supa.from('projetos').update({ ...p, editado: new Date().toISOString() }).eq('id', id).select().single(); if (error) throw error; setProjetos(ps => ps.map(x => (x.id === id ? data : x))); return data },
      async removeProjeto (id) { const { error } = await supa.from('projetos').delete().eq('id', id); if (error) throw error; setProjetos(ps => ps.filter(x => x.id !== id)) },
      async addNota (n) { const { data, error } = await supa.from('notas').insert(n).select().single(); if (error) throw error; setNotas(ns => [data, ...ns]); return data },
      async updateNota (id, p) { const { data, error } = await supa.from('notas').update({ ...p, editado: new Date().toISOString() }).eq('id', id).select().single(); if (error) throw error; setNotas(ns => [data, ...ns.filter(x => x.id !== id)]); return data },
      async removeNota (id) { const { error } = await supa.from('notas').delete().eq('id', id); if (error) throw error; setNotas(ns => ns.filter(x => x.id !== id)) },
      async markInbox (id) { await supa.from('registos_inbox').update({ processado: true }).eq('id', id); setInboxWait(w => w.filter(x => x.id !== id)) }
    }
  }, [rows, orc, projetos, notas, area, tarefas, rotinas, feitos, prefs, recompensas, resgates, sono, saldos, reais, correcoes, inboxWait, month, conta, error, load, importInbox])

  return <Ctx.Provider value={api}>{children}</Ctx.Provider>
}

export function useSession () {
  const [s, setS] = useState(undefined)
  useEffect(() => {
    supa.auth.getSession().then(({ data }) => setS(data.session))
    const { data } = supa.auth.onAuthStateChange((_e, sess) => setS(sess))
    return () => data.subscription.unsubscribe()
  }, [])
  return s
}
