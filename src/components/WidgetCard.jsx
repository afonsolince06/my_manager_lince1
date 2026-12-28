import { useEffect, useState } from 'react'
import { supa } from '../lib/supabase.js'
import { novaChave, hashChave, scriptCom } from '../lib/widgetScript.js'
import { fmtD, isoDay } from '../lib/format.js'
import { toast } from './ui.jsx'

const dia = q => fmtD(isoDay(new Date(q)))

/** cria a chave do widget do iPhone. Só guarda o hash, por isso o texto só se vê uma vez; criar outra desliga a anterior. */
export default function WidgetCard () {
  const [k, setK] = useState(null)
  const [texto, setTexto] = useState('')
  const [busy, setBusy] = useState(false)
  async function ler () { const { data } = await supa.from('widget_chaves').select('hash,criado,usado_em').order('criado', { ascending: false }).limit(1); setK(data?.[0] || null) }
  useEffect(() => { ler() }, [])
  const fazer = f => async () => { setBusy(true); try { await f() } catch (e) { toast('Não consegui: ' + e.message) } setBusy(false) }
  const criar = fazer(async () => {
    const chave = novaChave(); const hash = await hashChave(chave)
    const { error } = await supa.from('widget_chaves').insert({ hash }); if (error) throw error
    const { error: e2 } = await supa.from('widget_chaves').delete().neq('hash', hash); if (e2) throw e2
    setTexto(scriptCom(chave, location.origin)); await ler()
  })
  const desligar = fazer(async () => {
    const { error } = await supa.from('widget_chaves').delete().neq('hash', ''); if (error) throw error
    setTexto(''); setK(null); toast('Widget desligado.')
  })
  async function copiar () { try { await navigator.clipboard.writeText(texto); toast('Copiado. Cola no Scriptable.') } catch { toast('Não consegui copiar. Seleciona o texto e copia.') } }
  return (
    <section className="card">
      <div className="ch"><h2>Widget do iPhone</h2></div>
      <p className="note">Mostra o dinheiro e o teu dia no ecrã do iPhone, com a app grátis Scriptable. Quem tiver o texto que vais copiar consegue ler os teus movimentos, tarefas e calendário (não os pode mudar), por isso não o partilhes.</p>
      {k && !texto && <p className="note">Ligado desde {dia(k.criado)}{k.usado_em ? ` · última leitura ${dia(k.usado_em)}` : ' · ainda sem leituras'}. Se precisares do texto outra vez, cria um novo: o anterior deixa de funcionar.</p>}
      {texto && <>
        <p className="note">Copia agora, porque só aparece esta vez. No Scriptable toca em +, cola e dá-lhe o nome “A minha app”.</p>
        <textarea className="wscript" readOnly rows={5} value={texto} aria-label="Texto para o Scriptable" onFocus={e => e.target.select()} />
        <button className="btn primary" type="button" onClick={copiar}>Copiar</button>
      </>}
      {k && <p className="note">Tamanhos: pequeno mostra o que vem a seguir, médio o saldo com o gasto de hoje, grande os teus dias. Para trocar, escreve em Parameter: <b>dinheiro</b> ou <b>pontos</b> (pequeno), <b>seguir</b> (médio), <b>dia</b> (grande).</p>}
      <div className="row-btns">
      {!texto && <button className="btn primary" type="button" disabled={busy} onClick={criar}>{k ? 'Criar texto novo' : 'Ligar widget'}</button>}
      {k && <button className="btn" type="button" disabled={busy} onClick={desligar}>Desligar</button>}
      </div>
    </section>
  )
}
