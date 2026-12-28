import { useMemo, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useData } from '../lib/store.jsx'
import { useEventos } from '../lib/useCalendar.js'
import { porDia, dayScore, weekDelta, monthMap, prazos as prazosOf, renovacoes, aSeguir, semana, addDays, porArea, semanaAneis, transitadas, ativa } from '../lib/hub.js'
import { efeito, escondido, juntarPares } from '../lib/model.js'
import { diaHoje, diaDe, today, fmtD, eur, MESES, monthOf } from '../lib/format.js'
import { Icon, Money, Section, toast } from '../components/ui.jsx'
import { AreaBar, useAreas } from '../components/Areas.jsx'
import { NewTaskSheet, TaskRow, TaskSheet } from '../components/Tasks.jsx'
import { RotSheet, RoutineList, useRotinas } from '../components/Routines.jsx'
import { TxList } from '../components/Tx.jsx'
import DayBars from '../components/DayBars.jsx'
import Deadlines from '../components/Deadlines.jsx'
import { ProjectCard } from './Projects.jsx'
import { useGame } from '../lib/useGame.js'

function Ring ({ v, size = 38, label, hoje, fut }) {
  const r = (size - 5) / 2, c = 2 * Math.PI * r
  return <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className={'wk-r' + (hoje ? ' hoje' : '') + (fut ? ' fut' : '')} aria-hidden="true"><circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--track)" strokeWidth="3.5" />{v != null && <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={v >= 80 ? 'var(--pos)' : v >= 50 ? 'var(--accent)' : 'var(--warn)'} strokeWidth="3.5" strokeLinecap="round" strokeDasharray={`${c * v / 100} ${c}`} transform={`rotate(-90 ${size / 2} ${size / 2})`} />}<text x="50%" y="53%" textAnchor="middle" dominantBaseline="middle" fontSize="13" fontWeight="600" fill="currentColor">{label}</text></svg>
}
const DS = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom']
const DIAS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado']
const saud = h => (h < 6 ? 'Boa noite' : h < 13 ? 'Bom dia' : h < 20 ? 'Boa tarde' : 'Boa noite')
const daysIn = m => { const [y, mm] = m.split('-').map(Number); return new Date(y, mm, 0).getDate() }
const emMin = n => n < 60 ? `daqui a ${n} min` : `daqui a ${Math.floor(n / 60)}h${n % 60 ? String(n % 60).padStart(2, '0') : ''}`

// o que gastaste este mês, dia a dia, e os últimos movimentos
function MoneyCard ({ rows, pd }) {
  const D = useData(); const t = today(); const m = monthOf(t)
  const [dia, setDia] = useState('')
  const doMes = useMemo(() => rows.filter(r => monthOf(r.data) === m), [rows, m])
  const gasto = doMes.reduce((s, r) => (r.fluxo2 === 'gasto' ? s - efeito(r) : s), 0)
  const hojeC = doMes.reduce((s, r) => (r.fluxo2 === 'gasto' && r.data === t ? s - efeito(r) : s), 0)
  const ultimos = useMemo(() => juntarPares(rows.filter(r => !escondido(r)), D.all).slice(0, 4), [rows, D.all])
  // o Início mostra sempre o mês de hoje e todas as contas, mesmo que noutra página tenhas escolhido outro mês ou só uma conta
  const abrir = () => { D.setMonth(m); D.setConta('') }
  return (
    <section className="mcard">
      <div className="card hero">
        <div className="he-t"><Link className="lbl" to="/dinheiro" onClick={abrir}>Gastaste em {MESES[+m.slice(5) - 1]}<Icon n="right" s={16} /></Link><Link className="he-b" to="/assistente"><Icon n="plus" s={18} />Registar</Link></div>
        <Link className="hero-n" to="/dinheiro" onClick={abrir}><Money c={gasto} big /></Link>
        <p className="he-s">{hojeC > 0 ? `Hoje ${eur(hojeC)}` : 'Hoje ainda nada'}{pd && (pd.resto < 0 ? ` · ${eur(-pd.resto)} acima dos orçamentos` : pd.sobraHoje >= 0 ? ` · ainda podes gastar ${eur(pd.sobraHoje)} hoje` : ` · ${eur(-pd.sobraHoje)} acima do limite de hoje`)}</p>
        <DayBars rows={doMes} month={m} sel={dia} onPick={setDia} height={72} />
        {dia && <Link className="he-l" to={'/movimentos?d=' + dia} onClick={abrir}>Ver os movimentos de {fmtD(dia)}<Icon n="right" s={16} /></Link>}
      </div>
      <div className="mc-l"><TxList rows={ultimos} empty="Ainda sem movimentos." /><Link className="more" to="/movimentos" onClick={abrir}>Todos os movimentos</Link></div>
    </section>
  )
}

export default function Hub () {
  const D = useData(); const nav = useNavigate(); const G = useGame()
  const hoje = diaHoje(); const now = new Date(); const agoraMin = now.getHours() * 60 + now.getMinutes() + (hoje < today() ? 24 * 60 : 0)
  const cal = useEventos(D.prefs.calendarios || [])
  const [sp, setSp] = useSearchParams()
  const [novo, setNovo] = useState(() => (sp.get('nova') === 'tarefa' ? {} : null)) // o widget do iPhone abre /?nova=tarefa
  const [tarefa, setTarefa] = useState(null)
  const [rotSheet, setRotSheet] = useState(false)
  const rot = useRotinas()
  const rows = useMemo(() => D.all.filter(r => r.estado !== 'no extrato'), [D.all])
  const pd = useMemo(() => porDia(rows, D.orcamentos, hoje), [rows, D.orcamentos, hoje])
  const tarefasA = useMemo(() => D.area ? D.tarefas.filter(t => t.area === D.area) : D.tarefas, [D.tarefas, D.area])
  const ctx = useMemo(() => ({ tarefas: tarefasA, rotinas: D.rotinas, feitos: D.feitos, rows, limiteDiaC: pd ? Math.round(pd.limite / daysIn(monthOf(hoje))) : 0 }), [tarefasA, D.rotinas, D.feitos, rows, pd, hoje])
  const sc = useMemo(() => dayScore({ ...ctx, d: hoje }), [ctx, hoje])
  const delta = useMemo(() => weekDelta(ctx, hoje), [ctx, hoje])
  const sem = useMemo(() => semanaAneis(ctx, hoje), [ctx, hoje])
  const mapa = useMemo(() => monthMap(ctx, monthOf(hoje), hoje), [ctx, hoje])
  const conta = Object.fromEntries(porArea(D.tarefas, useAreas(), hoje).filter(a => a.total).map(a => [a.id, `${a.feitas}/${a.total}`]))
  const trans = transitadas(tarefasA, hoje)
  const ord = (a, b) => (b.prioridade || 0) - (a.prioridade || 0) || (a.hora || '99').localeCompare(b.hora || '99')
  const deHoje = tarefasA.filter(t => ativa(t) && !t.feito && t.data === hoje).sort(ord)
  const feitasHoje = tarefasA.filter(t => t.feito && t.feito_em && diaDe(t.feito_em) === hoje)
  async function paraHoje (T) { try { for (const t of T) await D.updateTarefa(t.id, { data: hoje }); toast(T.length === 1 ? 'Passou para hoje.' : `${T.length} tarefas passaram para hoje.`) } catch (e) { toast('Não guardei: ' + e.message) } }
  const projAtivos = D.projetos.filter(p => (!D.area || p.area === D.area) && !['entregue', 'arquivado'].includes(p.estado))
  const pz = prazosOf(tarefasA, projAtivos, hoje, 30)
  const renov = D.area && D.area !== 'Pessoal' ? [] : renovacoes(rows, hoje, 5)
  const evHoje = cal.ev.filter(e => e.dia === hoje)
  const nx = aSeguir({ eventos: evHoje, tarefas: tarefasA, hoje, agoraMin })
  const prox = nx.hoje[0]
  const wd = new Date(hoje + 'T12:00').getDay()
  const revisao = wd === 0 || wd === 1 ? semana({ rows, tarefas: D.tarefas, sono: D.sono, ctx }, wd === 0 ? hoje : addDays(hoje, -1)) : null
  const nome = D.prefs.nome || ''
  const planear = () => nav('/assistente?q=' + encodeURIComponent('Planeia o meu dia'))
  const pessoal = !D.area || D.area === 'Pessoal'

  return (
    <>
      <header className="top hub-top">
        <div className="top-r1">
          <div className="hello-h"><p className="lbl">{DIAS[wd][0].toUpperCase() + DIAS[wd].slice(1)}, {+hoje.slice(8)} de {MESES[+hoje.slice(5, 7) - 1]}</p><h1 className="ptitle">{saud(now.getHours())}{nome ? ', ' + nome : ''}</h1></div>
          <div className="hub-ic"><Link className="ibtn" to="/dia" aria-label={`Jogo, nível ${G.nivel}`}><span className="lvl-dot">{G.nivel}</span></Link><button className="ibtn" type="button" aria-label="Menu" onClick={() => dispatchEvent(new Event('open-drawer'))}><Icon n="menu" /></button></div>
        </div>
        <AreaBar conta={conta} />
      </header>

      <div className="cols">
        <div className="col">
          {pessoal && <MoneyCard rows={rows} pd={pd} />}

          {projAtivos.length > 0 && (
            <section className="blk o4">
              <div className="ch"><h2>Projetos</h2><Link className="lk" to="/projetos">Ver todos</Link></div>
              <div className="hs">{projAtivos.sort((a, b) => (a.prazo || '9999').localeCompare(b.prazo || '9999')).slice(0, 6).map(p => <ProjectCard key={p.id} p={p} />)}</div>
            </section>
          )}
        </div>

        <div className="col">
          {prox && (
            <section className="card next o1">
              <span className="nx-h num">{prox.h}</span>
              <span className="nx-t"><b>{prox.titulo}</b><small>{prox.agora ? 'agora' : emMin(prox.quando - agoraMin)} · {prox.sub}</small></span>
              {nx.hoje[1] && <span className="nx-d"><b className="num">{nx.hoje[1].h}</b><small>{nx.hoje[1].titulo}</small></span>}
            </section>
          )}

          {pessoal && (
            <section className="card o2">
              <div className="ch"><h2>Rotinas</h2>{rot.hoje.length > 0 && <Link className="lk" to="/dia">{rot.feitas} de {rot.hoje.length}</Link>}</div>
              {rot.hoje.length > 0 ? <RoutineList /> : <p className="empty">{D.rotinas.some(r => r.ativo) ? 'Hoje não tens rotinas.' : 'Ainda não tens rotinas.'}</p>}
              {!D.rotinas.some(r => r.ativo) && <button className="btn" type="button" style={{ width: '100%' }} onClick={() => setRotSheet(true)}>Criar rotinas</button>}
            </section>
          )}

          <section className="card o3">
            <div className="ch"><h2>Tarefas de hoje</h2><Link className="lk" to="/dia">Ver todas</Link></div>
            {!trans.length && !deHoje.length && !feitasHoje.length && <p className="empty">Nada para hoje.</p>}
            <ul className="tasks">
              {trans.slice(0, 5).map(t => <TaskRow key={t.id} x={t} onOpen={setTarefa} right={<button type="button" className="chip" onClick={() => paraHoje([t])}>Para hoje</button>} />)}
              {deHoje.map(t => <TaskRow key={t.id} x={t} onOpen={setTarefa} sem={['data']} />)}
              {feitasHoje.slice(0, 3).map(t => <TaskRow key={t.id} x={t} onOpen={setTarefa} sem={['data']} />)}
            </ul>
            {trans.length > 1 && <button className="linkbtn" type="button" onClick={() => paraHoje(trans)}>Passar as {trans.length} atrasadas para hoje</button>}
            <div className="row2" style={{ marginTop: 10 }}><button className="btn" type="button" onClick={() => setNovo({})}><Icon n="plus" s={18} />Nova tarefa</button><button className="btn" type="button" onClick={planear}><Icon n="spark" s={18} />Planear o dia</button></div>
          </section>

          {(pz.length > 0 || renov.length > 0) && (
            <section className="blk o5">
              <div className="ch"><h2>Prazos</h2><button type="button" className="lk" onClick={() => setNovo({ tipo: 'exame', area: D.area || 'Universidade', data: addDays(hoje, 7) })}>Novo prazo</button></div>
              <Deadlines L={pz} onTask={setTarefa} />
              {renov.map(r => <p key={r.nome} className="renov"><Icon n="repeat" s={16} /><span>{r.nome} renova {r.faltam === 0 ? 'hoje' : r.faltam === 1 ? 'amanhã' : `daqui a ${r.faltam} dias`}</span><b className="num">{eur(r.valor)}</b></p>)}
            </section>
          )}

          <section className="card wk o6">
            <div className="ch"><h2>A tua semana</h2>{sc.score != null && <span className="hint">hoje <b className="num">{sc.score}%</b></span>}</div>
            <div className="wk-row">{sem.map((x, i) => <button key={x.d} type="button" className="wk-d" onClick={() => nav('/dia')} aria-label={`${DS[i]}: ${x.score == null ? 'sem dados' : x.score + '%'}`}><small>{DS[i]}</small><Ring v={x.score} label={+x.d.slice(8)} hoje={x.d === hoje} fut={x.futuro} /></button>)}</div>
            <p className="note">{sc.parts.length ? 'Hoje: ' + sc.parts.map(p => `${p.k.toLowerCase()} ${Math.round(p.v * 100)}%`).join(', ') + '.' : 'Cria rotinas, tarefas para hoje ou orçamentos para teres pontuação.'}{delta ? ` Estás ${Math.abs(delta)} ${Math.abs(delta) === 1 ? 'ponto' : 'pontos'} ${delta > 0 ? 'acima' : 'abaixo'} da semana passada.` : ''}</p>
            {revisao && (
              <div className="rv">
                <p className="lbl">Revisão de {fmtD(revisao.ini)} a {fmtD(revisao.fim)}</p>
                <div className="rv-g">
                  <span><b className="num">{revisao.score ?? '—'}{revisao.score != null && '%'}</b><small>pontuação média</small></span>
                  <span><b className="num">{revisao.feitas}</b><small>tarefas feitas</small></span>
                  <span><b className="num">{eur(revisao.gasto)}</b><small>gastos</small></span>
                  <span><b className="num">{revisao.sonoMed ? `${Math.floor(revisao.sonoMed / 60)}h${String(revisao.sonoMed % 60).padStart(2, '0')}` : '—'}</b><small>sono médio</small></span>
                </div>
                <button className="btn" type="button" style={{ width: '100%', marginTop: 12 }} onClick={() => nav('/assistente?q=' + encodeURIComponent('Resumo da semana'))}>Ver resumo da semana</button>
              </div>
            )}
          </section>

          <Section id="h-mapa" style={{ order: 7 }} title={'Mapa de ' + MESES[+hoje.slice(5, 7) - 1]} right={(() => { const v = mapa.filter(x => x.score != null); return v.length ? `${v.filter(x => x.score >= 80).length} dias ≥ 80%` : '' })()}>
            <div className="mmap">
              {['S', 'T', 'Q', 'Q', 'S', 'S', 'D'].map((l, i) => <span key={'h' + i} className="mm-h">{l}</span>)}
              {Array.from({ length: (new Date(mapa[0].d + 'T12:00').getDay() + 6) % 7 }, (_, i) => <span key={'e' + i} />)}
              {mapa.map(x => {
                const lv = x.score == null ? 0 : x.score >= 90 ? 4 : x.score >= 70 ? 3 : x.score >= 40 ? 2 : 1
                return <span key={x.d} className={'mm-d l' + lv + (x.d === hoje ? ' hoje' : '') + (x.futuro ? ' fut' : '')} title={x.score == null ? fmtD(x.d) : `${fmtD(x.d)}: ${x.score}%`}>{+x.d.slice(8)}</span>
              })}
            </div>
            <p className="note">Verde mais forte = dia mais cumprido (rotinas, tarefas do dia e gasto dentro do limite).</p>
          </Section>
        </div>
      </div>
      {tarefa && <TaskSheet x={tarefa} onClose={() => setTarefa(null)} />}
      {rotSheet && <RotSheet onClose={() => setRotSheet(false)} />}
      {novo && <NewTaskSheet preset={novo} onClose={() => { setNovo(null); if (sp.has('nova')) setSp({}, { replace: true }) }} />}
    </>
  )
}
