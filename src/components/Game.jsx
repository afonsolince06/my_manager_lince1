import { useEffect, useRef, useState } from 'react'
import { useData, ls } from '../lib/store.jsx'
import { useGame } from '../lib/useGame.js'
import { budgetName } from '../lib/game.js'
import { MAX_COR, MISSAO, BAU, COMBOS, KO_XP } from '../lib/rpg.js'
import { LIFE_PTS } from '../lib/life.js'
import { catName } from '../lib/categories.js'
import { eur, fmtD } from '../lib/format.js'
import { Section, Sheet, Seg, toast } from './ui.jsx'

const label = e => ({
  semana: () => `${e.ok ? '' : 'Falhaste a '}semana até ${fmtD(e.d)} · ${budgetName(e.b, catName)}`,
  mes: () => `Mês de ${fmtD(e.d).split(' ')[1]} · ${budgetName(e.b, catName)}`,
  perfeito: () => 'Mês perfeito nos orçamentos',
  tarefa: () => 'Tarefa · ' + e.txt,
  'tarefa-atrasada': () => 'Tarefa atrasada · ' + e.txt,
  rotina: () => 'Rotina · ' + e.txt,
  'rotina-falhada': () => 'Rotina falhada · ' + e.txt,
  'dia-perfeito': () => '✨ Dia perfeito',
  missao: () => '🎯 Missão · ' + e.txt,
  bau: () => '🧰 Baú das missões',
  combo: () => '🔥 ' + e.txt,
  conquista: () => '🏅 Conquista · ' + e.txt,
  ko: () => '💥 ' + e.txt,
  coracao: () => '💔 ' + e.txt,
  'coracao+': () => '❤️ ' + e.txt,
  resgate: () => '🎁 ' + e.txt
}[e.tipo] || (() => e.txt || e.tipo))()

export const Hearts = ({ n }) => <span className="hearts" aria-label={`${n} de ${MAX_COR} corações`}>{Array.from({ length: MAX_COR }, (_, i) => <i key={i} className={i < n ? 'on' : ''}>{i < n ? '❤️' : '🖤'}</i>)}</span>

// cartão compacto (Início, orçamentos)
export default function GameCard () {
  const G = useGame(); const [open, setOpen] = useState(false)
  return (
    <>
      <Celebrate G={G} />
      <button type="button" className="game" onClick={() => setOpen(true)}>
        <span className="g-lvl">{G.nivel}</span>
        <span className="g-t"><b>{G.nome} <Hearts n={G.coracoes} /></b><small>{G.xp} XP{G.xpHoje ? ` · hoje ${G.xpHoje > 0 ? '+' : ''}${G.xpHoje}` : ''} · 🪙 {G.moedas}</small><span className="track"><i style={{ width: G.prog * 100 + '%' }} /></span></span>
        {G.seq > 0 && <span className="g-seq">🔥 {G.seq}</span>}
      </button>
      {open && <GameSheet G={G} onClose={() => setOpen(false)} />}
    </>
  )
}

// painel completo (página Dia)
export function Hud () {
  const G = useGame(); const [open, setOpen] = useState(null)
  const H = G.hoje
  return (
    <>
      <Celebrate G={G} />
      <Section id="jogo" title="Jogo" right={`nível ${G.nivel} · ${'❤️'.repeat(G.coracoes)} · 🪙 ${G.moedas}`}>
        <button type="button" className="hud-top" onClick={() => setOpen('hist')}>
          <span className="g-lvl big">{G.nivel}</span>
          <span className="g-t"><b>{G.nome}</b><small>{G.xp} XP · faltam {G.falta} para o nível {G.nivel + 1}</small><span className="track"><i style={{ width: G.prog * 100 + '%' }} /></span></span>
        </button>
        <div className="hud-stats">
          <button type="button" onClick={() => setOpen('regras')}><Hearts n={G.coracoes} /><small>corações</small></button>
          <button type="button" onClick={() => setOpen('regras')}><b>🔥 {G.seq}</b><small>{G.seq === 1 ? 'dia perfeito' : 'dias perfeitos'}</small></button>
          <button type="button" onClick={() => setOpen('loja')}><b>🪙 {G.moedas}</b><small>moedas · loja</small></button>
        </div>
        {G.avisos.length > 0 && <ul className="avisos">{G.avisos.map((a, i) => <li key={i} className={a.n}>{a.t}</li>)}</ul>}
        {H && <>
          <div className="ch" style={{ marginTop: 14 }}><h2>Missões de hoje</h2><span className="hint">{H.missoes.filter(m => m.ok && !m.pendente).length}/{H.missoes.length}</span></div>
          <ul className="quests">{H.missoes.map(m => (
            <li key={m.k} className={m.ok ? (m.pendente ? 'pend' : 'ok') : ''}>
              <span className="q-i">{m.ok ? (m.pendente ? '⏳' : '✓') : '🎯'}</span>
              <span className="q-t">{m.t}<small>{m.pendente ? 'conta às 2h se continuares assim' : m.de > 1 ? `${Math.min(m.v, m.de)} de ${m.de}` : m.k === 'gastoBaixo' ? `${eur(m.extra)} hoje` : m.ok ? 'feita' : 'por fazer'} · +{MISSAO.xp} XP +{MISSAO.moedas} 🪙</small>{m.de > 1 && <span className="track"><i style={{ width: Math.min(1, m.v / m.de) * 100 + '%' }} /></span>}</span>
            </li>))}</ul>
          <p className="note">As 3 cumpridas abrem o baú: +{BAU.xp} XP, +{BAU.moedas} 🪙 e um coração.</p>
        </>}
        <div className="row2" style={{ marginTop: 12 }}>
          <button className="btn" type="button" onClick={() => setOpen('conq')}>🏅 Conquistas {G.conquistas.filter(c => c.quando).length}/{G.conquistas.length}</button>
          <button className="btn" type="button" onClick={() => setOpen('loja')}>🎁 Loja</button>
        </div>
      </Section>
      {open && <GameSheet G={G} tab={open} onClose={() => setOpen(null)} />}
    </>
  )
}

function GameSheet ({ G, tab: t0 = 'hist', onClose }) {
  const [tab, setTab] = useState(t0)
  return (
    <Sheet title={`Nível ${G.nivel} · ${G.nome}`} onClose={onClose}>
      <Seg small value={tab} onChange={setTab} options={[['hist', 'Histórico'], ['conq', 'Conquistas'], ['loja', 'Loja'], ['regras', 'Regras']]} />
      {tab === 'hist' && <ul className="kv">{G.ev.filter(e => e.pts || e.moedas || e.tipo.startsWith('coracao')).slice(0, 200).map((e, i) => <li key={i}><span><span>{label(e)}{e.gasto != null && <small> · {eur(e.gasto)} de {eur(e.limite)}</small>}<small> · {fmtD(e.d)}</small></span></span><b className={'num ' + (e.pts > 0 || e.moedas > 0 || e.tipo === 'coracao+' ? 'pos' : 'neg')}>{e.pts ? (e.pts > 0 ? '+' : '') + e.pts : e.moedas ? (e.moedas > 0 ? '+' : '') + e.moedas + ' 🪙' : e.tipo === 'coracao+' ? '+❤️' : '−❤️'}</b></li>)}</ul>}
      {tab === 'conq' && <ul className="badges">{G.conquistas.map(c => <li key={c.id} className={c.quando ? 'on' : ''}><span className="b-e">{c.quando ? c.e : '🔒'}</span><b>{c.t}</b><small>{c.d}{c.quando ? ' · ' + fmtD(c.quando) : ''}</small></li>)}</ul>}
      {tab === 'loja' && <Loja G={G} />}
      {tab === 'regras' && <div className="rules">
        <p><b>XP</b> faz-te subir de nível. <b>🪙 Moedas</b> trocam-se na loja por recompensas que tu escolhes.</p>
        <p>✅ Rotinas e tarefas dão os pontos delas em XP e moedas. ✨ Um dia com todas as rotinas dá +{LIFE_PTS.diaPerfeito} e um coração.</p>
        <p>🎯 Todos os dias há 3 missões novas: +{MISSAO.xp} XP e +{MISSAO.moedas} 🪙 cada uma. As 3 abrem o 🧰 baú: +{BAU.xp} XP, +{BAU.moedas} 🪙 e um coração.</p>
        <p>🔥 Combos de dias perfeitos seguidos: {Object.entries(COMBOS).map(([d, v]) => `${d} dias +${v}`).join(', ')} (XP e moedas).</p>
        <p>💔 Tens {MAX_COR} corações. Perdes um por cada rotina falhada, tarefa atrasada ou semana acima do orçamento. Sem corações é <b>KO</b>: {KO_XP} XP e voltas a 3 corações.</p>
        <p>🏅 Cada conquista desbloqueada dá +5 XP e +10 🪙.</p>
        <p className="note">O dia muda às 2h. Missões como "dia sem apostas" só contam quando o dia acaba.</p>
      </div>}
    </Sheet>
  )
}

function Loja ({ G }) {
  const D = useData()
  const [t, setT] = useState(''); const [c, setC] = useState(''); const [e, setE] = useState('🎁')
  const R = D.recompensas.filter(r => r.ativo)
  async function add () { const custo = parseInt(c, 10); if (!t.trim() || !(custo > 0)) return toast('Dá um nome e um preço em moedas.'); try { await D.addRecompensa({ titulo: t.trim(), custo, emoji: e }); setT(''); setC('') } catch (er) { toast('Não guardei: ' + er.message) } }
  async function buy (r) { if (G.moedas < r.custo) return toast(`Faltam-te ${r.custo - G.moedas} 🪙.`); try { await D.resgatar(r); toast(`${r.emoji} ${r.titulo}! Mereceste.`); confetti() } catch (er) { toast('Não guardei: ' + er.message) } }
  return (
    <>
      <p className="note" style={{ marginTop: 10 }}>Tens <b>🪙 {G.moedas}</b>. Cria as tuas recompensas e troca-as quando tiveres moedas. Só valem se cumprires a troca a sério.</p>
      {!R.length && <p className="empty">Ainda sem recompensas. Ideias: 🍔 jantar fora (60), 🎮 1h de jogos (20), 😴 manhã sem despertador (40), 🛍️ comprar algo até 15 € (120).</p>}
      <ul className="shop">{R.map(r => { const pode = G.moedas >= r.custo; return (
        <li key={r.id}><span className="b-e">{r.emoji}</span><span className="s-t"><b>{r.titulo}</b><small>🪙 {r.custo}{!pode ? ` · faltam ${r.custo - G.moedas}` : ''}</small>{!pode && <span className="track"><i style={{ width: Math.min(1, G.moedas / r.custo) * 100 + '%' }} /></span>}</span>
          <button className="btn sm" type="button" disabled={!pode} onClick={() => buy(r)}>Trocar</button><button className="linkbtn neg" type="button" onClick={() => D.tirarRecompensa(r.id)} aria-label="Tirar recompensa">✕</button></li>) })}</ul>
      <h3 className="sub-h">Nova recompensa</h3>
      <div className="chips scroll">{['🎁', '🍔', '🎮', '🍿', '😴', '🛍️', '🍦', '🎬', '⚽', '🍺'].map(x => <button key={x} type="button" className="chip" aria-pressed={e === x} onClick={() => setE(x)}>{x}</button>)}</div>
      <div className="grid2"><label className="field">Recompensa<input value={t} onChange={ev => setT(ev.target.value)} placeholder="Jantar fora" /></label><label className="field">Preço (🪙)<input inputMode="numeric" value={c} onChange={ev => setC(ev.target.value)} placeholder="60" /></label></div>
      <button className="btn primary" type="button" style={{ width: '100%' }} onClick={add}>Adicionar à loja</button>
    </>
  )
}

// confetes e avisos quando algo muda desde a última vez que abriste a app
export function confetti () {
  const box = document.createElement('div'); box.className = 'confetti'
  const cols = ['#BCE1FF', '#86d993', '#f0c35a', '#ff9a90', '#d9d1fb']
  for (let i = 0; i < 60; i++) { const p = document.createElement('i'); p.style.left = Math.random() * 100 + '%'; p.style.background = cols[i % cols.length]; p.style.animationDelay = Math.random() * 0.4 + 's'; p.style.transform = `rotate(${Math.random() * 360}deg)`; box.appendChild(p) }
  document.body.appendChild(box); setTimeout(() => box.remove(), 2600)
}
let celebrated = false
function Celebrate ({ G }) {
  const [lvl, setLvl] = useState(null); const first = useRef(true)
  useEffect(() => {
    if (celebrated && first.current) { first.current = false; return }
    first.current = false; celebrated = true
    const prev = ls.get('jogo:visto', null)
    const now = { nivel: G.nivel, xp: G.xp, conq: G.conquistas.filter(c => c.quando).map(c => c.id), ko: G.ev.filter(e => e.tipo === 'ko').length, baus: G.ev.filter(e => e.tipo === 'bau').length, combos: G.ev.filter(e => e.tipo === 'combo').length }
    ls.set('jogo:visto', now)
    if (!prev) return
    if (now.nivel > prev.nivel) { setLvl(now.nivel); confetti(); return }
    const novas = G.conquistas.filter(c => c.quando && !prev.conq.includes(c.id))
    if (novas.length) { toast(`🏅 Conquista: ${novas.map(c => c.e + ' ' + c.t).join(', ')}! +5 XP`); confetti() }
    if (now.baus > prev.baus) { toast('🧰 Abriste o baú! +5 XP, +10 🪙 e um coração.'); confetti() }
    if (now.combos > prev.combos) toast('🔥 Combo! ' + G.ev.find(e => e.tipo === 'combo').txt)
    if (now.ko > prev.ko) toast('💥 KO! Ficaste sem corações: −10 XP.')
  }, [G.xp, G.nivel])
  if (!lvl) return null
  return (
    <div className="lvlup" onClick={() => setLvl(null)} role="dialog" aria-label="Subiste de nível">
      <div><span className="g-lvl huge">{lvl}</span><h2>Subiste de nível!</h2><p>Agora és <b>{G.nome}</b>.</p><button className="btn primary" type="button">Boa!</button></div>
    </div>
  )
}
