import { useMemo, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useData } from '../lib/store.jsx'
import { useEventos } from '../lib/useCalendar.js'
import { porDia, scoreSeries, weekDelta, monthMap, prazos as prazosOf, renovacoes, aSeguir, semana, faltamTxt, TIPOS, areaInfo, addDays, porArea, semanaAneis, transitadas } from '../lib/hub.js'
import { diaHoje, fmtD, eur, MESES, monthOf } from '../lib/format.js'
import { Icon, Section, toast } from '../components/ui.jsx'
import { AreaBar, useAreas } from '../components/Areas.jsx'
import { NewTaskSheet } from '../components/Tasks.jsx'
import { ProjectCard } from './Projects.jsx'
import { useGame } from '../lib/useGame.js'

function Ring ({ v, size = 36, label, hoje, fut }) {
  const r = (size - 5) / 2, c = 2 * Math.PI * r
  return <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className={'wk-r' + (hoje ? ' hoje' : '') + (fut ? ' fut' : '')} aria-hidden="true"><circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--track)" strokeWidth="3.5" />{v != null && <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={v >= 80 ? 'var(--pos)' : v >= 50 ? 'var(--accent)' : 'var(--warn)'} strokeWidth="3.5" strokeLinecap="round" strokeDasharray={`${c * v / 100} ${c}`} transform={`rotate(-90 ${size / 2} ${size / 2})`} />}<text x="50%" y="53%" textAnchor="middle" dominantBaseline="middle" fontSize="12" fontWeight="600" fill="currentColor">{label}</text></svg>
}
const DS = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom']
const DIAS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado']
const saud = h => (h < 6 ? 'Boa noite' : h < 13 ? 'Bom dia' : h < 20 ? 'Boa tarde' : 'Boa noite')
const daysIn = m => { const [y, mm] = m.split('-').map(Number); return new Date(y, mm, 0).getDate() }
const emMin = n => n < 60 ? `daqui a ${n} min` : `daqui a ${Math.floor(n / 60)}h${n % 60 ? String(n % 60).padStart(2, '0') : ''}`

function Spark ({ s }) {
  const pts = s.map((x, i) => [i, x.score]).filter(p => p[1] != null)
  if (pts.length < 2) return null
  const W = 300, H = 64, n = s.length - 1
  const xy = ([i, v]) => [i / n * W, H - 6 - v / 100 * (H - 12)]
  const d = pts.map((p, k) => (k ? 'L' : 'M') + xy(p).map(v => v.toFixed(1)).join(' ')).join(' ')
  const last = xy(pts[pts.length - 1])
  return (
    <svg className="spark" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden="true">
      <defs><linearGradient id="sg" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="currentColor" stopOpacity=".28" /><stop offset="1" stopColor="currentColor" stopOpacity="0" /></linearGradient></defs>
      <path d={`${d} L${xy(pts[pts.length - 1])[0]} ${H} L${xy(pts[0])[0]} ${H} Z`} fill="url(#sg)" />
      <path d={d} fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
      <circle cx={last[0]} cy={last[1]} r="4" fill="currentColor" />
    </svg>
  )
}

export default function Hub () {
  const D = useData(); const nav = useNavigate(); const G = useGame()
  const hoje = diaHoje(); const now = new Date(); const agoraMin = now.getHours() * 60 + now.getMinutes() + (hoje < now.toISOString().slice(0, 10) ? 24 * 60 : 0)
  const cal = useEventos(D.prefs.calendarios || [])
  const [sp, setSp] = useSearchParams()
  const [novo, setNovo] = useState(() => (sp.get('nova') === 'tarefa' ? {} : null)) // o widget do iPhone abre /?nova=tarefa
  const rows = useMemo(() => D.all.filter(r => r.estado !== 'no extrato'), [D.all])
  const pd = useMemo(() => porDia(rows, D.orcamentos, hoje), [rows, D.orcamentos, hoje])
  const tarefasA = D.area ? D.tarefas.filter(t => t.area === D.area) : D.tarefas
  const ctx = { tarefas: tarefasA, rotinas: D.rotinas, feitos: D.feitos, rows, limiteDiaC: pd ? Math.round(pd.limite / daysIn(monthOf(hoje))) : 0 }
  const serie = useMemo(() => scoreSeries(ctx, hoje, 14), [D.tarefas, D.rotinas, D.feitos, rows, pd, hoje, D.area])
  const delta = useMemo(() => weekDelta(ctx, hoje), [serie])
  const sc = serie[serie.length - 1]
  const areasL = useAreas()
  const sem = useMemo(() => semanaAneis(ctx, hoje), [serie])
  const pa = porArea(D.tarefas, D.area ? areasL.filter(a => a.id === D.area) : areasL, hoje)
  const trans = transitadas(tarefasA, hoje)
  async function paraHoje (T) { try { for (const t of T) await D.updateTarefa(t.id, { data: hoje }); toast(T.length === 1 ? 'Passou para hoje.' : `${T.length} tarefas passaram para hoje.`) } catch (e) { toast('Não guardei: ' + e.message) } }
  async function feita (t) { try { await D.updateTarefa(t.id, { feito: true, feito_em: new Date().toISOString(), estado: 'feita' }); toast(`+${t.pontos} ${t.pontos === 1 ? 'ponto' : 'pontos'}. Boa!`) } catch (e) { toast('Não guardei: ' + e.message) } }
  const mapa = useMemo(() => monthMap(ctx, monthOf(hoje), hoje), [serie])
  const projAtivos = D.projetos.filter(p => (!D.area || p.area === D.area) && !['entregue', 'arquivado'].includes(p.estado))
  const pz = prazosOf(tarefasA, projAtivos, hoje, 30)
  const renov = D.area && D.area !== 'Pessoal' ? [] : renovacoes(rows, hoje, 5)
  const evHoje = cal.ev.filter(e => e.dia === hoje)
  const nx = aSeguir({ eventos: evHoje, tarefas: tarefasA, prazosL: pz, renov, hoje, agoraMin })
  const prox = nx.hoje[0]
  const wd = new Date(hoje + 'T12:00').getDay()
  const revisao = wd === 0 || wd === 1 ? semana({ rows, tarefas: D.tarefas, sono: D.sono, ctx }, wd === 0 ? hoje : addDays(hoje, -1)) : null
  const nome = D.prefs.nome || ''
  const abertasHoje = tarefasA.filter(t => !t.feito && t.estado !== 'cancelada' && t.data && t.data <= hoje).length
  const ACOES = [
    ['💶', 'Registar gasto', 'Texto ou voz', () => nav('/assistente')],
    ['✅', 'Nova tarefa', 'Com área e prazo', () => setNovo({})],
    ['🗓️', 'Planear o dia', 'Blocos de horário', () => nav('/assistente?q=' + encodeURIComponent('Planeia o meu dia'))],
    ['📝', 'Exame ou entrega', 'Contagem decrescente', () => setNovo({ tipo: 'exame', area: D.area || 'Universidade', data: addDays(hoje, 7) })],
    ['📁', 'Projetos', `${projAtivos.length} ativos`, () => nav('/projetos')],
    ['🌙', 'Sono', 'Como dormiste', () => nav('/sono')]
  ]

  return (
    <>
      <header className="top hub-top">
        <div className="top-r1">
          <div className="hello-h"><p className="lbl">{DIAS[wd][0].toUpperCase() + DIAS[wd].slice(1)}, {+hoje.slice(8)} de {MESES[+hoje.slice(5, 7) - 1]}</p><h1 className="ptitle">{saud(now.getHours())}{nome ? ', ' + nome : ''}</h1></div>
          <div className="hub-ic"><Link className="ibtn" to="/dia" aria-label="Jogo"><span className="lvl-dot">{G.nivel}</span></Link><button className="ibtn" type="button" aria-label="Menu" onClick={() => dispatchEvent(new Event('open-drawer'))}><Icon n="menu" /></button></div>
        </div>
        <AreaBar />
      </header>
      <div className="hub-body">

      <section className="card score" onClick={() => nav('/dia')}>
        <p className="lbl">Pontuação de hoje{D.area ? ' · ' + D.area : ''}</p>
        <div className="sc-n"><span className="num">{sc.score ?? '—'}</span>{sc.score != null && <small>%</small>}</div>
        {delta != null && <p className="sc-d"><span className={delta >= 0 ? 'up' : 'down'}>{delta >= 0 ? '▲' : '▼'} {Math.abs(delta)} pts</span> vs semana passada</p>}
        <Spark s={serie} />
        <div className="sc-parts">{sc.parts.length ? sc.parts.map(p => <span key={p.k}>{p.k} <b>{Math.round(p.v * 100)}%</b></span>) : <span>Cria rotinas, tarefas para hoje ou orçamentos para teres pontuação.</span>}</div>
      </section>

      <section className="card wk">
        <div className="wk-row">{sem.map((x, i) => <button key={x.d} type="button" className="wk-d" onClick={() => nav('/dia')} aria-label={`${DS[i]}: ${x.score ?? 'sem dados'}`}><small>{DS[i]}</small><Ring v={x.score} label={+x.d.slice(8)} hoje={x.d === hoje} fut={x.futuro} /><i>{x.n ? `${x.n} tar.` : ''}</i></button>)}</div>
      </section>

      <div className="agrid">{pa.map(a => (
        <section key={a.id} className="card acard" style={{ '--ac': a.cor }} onClick={() => D.setArea(D.area === a.id ? '' : a.id)}>
          <div className="ac-h"><span>{a.e} {a.id}</span><b className="num">{a.pct == null ? '—' : Math.round(a.pct * 100) + '%'}</b></div>
          <span className="track"><i style={{ width: (a.pct || 0) * 100 + '%', background: 'var(--ac)' }} /></span>
          <small>{a.total ? `${a.feitas} de ${a.total} hoje` : 'Nada para hoje'}</small>
          {a.prox.length > 0 && <ul>{a.prox.map(t => <li key={t.id}><button type="button" className="ac-ck" aria-label="Marcar como feita" onClick={e => { e.stopPropagation(); feita(t) }} /><span>{t.titulo}</span></li>)}</ul>}
        </section>))}
      </div>

      {trans.length > 0 && (
        <Section id="h-trans" title="Ficaram para trás" right={trans.length}>
          <ul className="carry">{trans.slice(0, 6).map(t => <li key={t.id}><span className="c-t"><b>{t.titulo}</b><small>era para {fmtD(t.data)}{t.area ? ' · ' + areaInfo(t.area).e + ' ' + t.area : ''}</small></span><button type="button" className="chip" onClick={() => paraHoje([t])}>Para hoje</button></li>)}</ul>
          {trans.length > 1 && <button className="btn" type="button" style={{ width: '100%', marginTop: 10 }} onClick={() => paraHoje(trans)}>Passar as {trans.length} para hoje</button>}
        </Section>
      )}

      <section className="card next">
        <div className="ch"><h2>A seguir</h2><Link className="hint" to="/dia">ver o dia</Link></div>
        {prox ? (
          <div className="nx-main">
            <span className="nx-h num">{prox.h}</span>
            <span className="nx-t"><b>{prox.titulo}</b><small>{prox.sub}</small></span>
            <span className="nx-when">{prox.agora ? 'agora' : emMin(prox.quando - agoraMin)}</span>
          </div>
        ) : <p className="empty" style={{ margin: 0 }}>{abertasHoje ? `Nada com hora marcada. Tens ${abertasHoje} ${abertasHoje === 1 ? 'tarefa' : 'tarefas'} para hoje.` : 'Nada marcado para o resto do dia.'}</p>}
        {nx.hoje.length > 1 && <ul className="nx-list">{nx.hoje.slice(1, 4).map(x => <li key={x.k}><span className="num">{x.h}</span><span>{x.titulo}</span></li>)}</ul>}
        {nx.depois.length > 0 && <ul className="nx-list soon">{nx.depois.slice(0, 4).map(x => <li key={x.k}><span>{x.tipo === 'subscricao' ? '🔁' : x.tipo === 'prazo' ? '⏳' : '•'}</span><span>{x.titulo} <small>{x.sub}{x.valor ? ' · ' + eur(x.valor) : ''}</small></span></li>)}</ul>}
        <button className="btn primary" type="button" style={{ width: '100%', marginTop: 12 }} onClick={() => nav('/assistente?q=' + encodeURIComponent('Planeia o meu dia'))}>✨ Planeia o meu dia</button>
      </section>

      <div className="qgrid">{ACOES.map(([e, t, s, f]) => <button key={t} type="button" className="qa" onClick={f}><span className="qa-e">{e}</span><b>{t}</b><small>{s}</small></button>)}</div>

      {(!D.area || D.area === 'Pessoal') && (
        <section className="card money" onClick={() => nav('/dinheiro')}>
          {pd ? <>
            <p className="lbl">Podes gastar</p>
            <p className="mn-n"><span className="num">{eur(pd.diaC)}</span> <small>por dia até ao fim do mês</small></p>
            <p className="note">{pd.hojeC ? `Hoje já foram ${eur(pd.hojeC)}${pd.sobraHoje >= 0 ? `, sobram ${eur(pd.sobraHoje)}.` : `, passaste ${eur(-pd.sobraHoje)}.`}` : 'Hoje ainda não gastaste nada nos orçamentos.'} Restam {eur(Math.max(0, pd.resto))} em {pd.dias} {pd.dias === 1 ? 'dia' : 'dias'}.</p>
            <span className="track"><i style={{ width: Math.min(100, pd.gasto / (pd.limite || 1) * 100) + '%', background: pd.gasto > pd.limite ? 'var(--neg)' : 'var(--accent)' }} /></span>
          </> : <><p className="lbl">Dinheiro</p><p className="note">Define orçamentos em Dinheiro para saberes quanto podes gastar por dia.</p></>}
        </section>
      )}

      {pz.length > 0 && (
        <Section id="h-prazos" title="Prazos e exames" right={pz.length}>
          <ul className="dl">{pz.slice(0, 6).map(p => (
            <li key={p.k} className={p.faltam <= 2 ? 'urg' : p.faltam <= 7 ? 'soon' : ''}>
              <span className="dl-n"><b className="num">{p.faltam}</b><small>{p.faltam === 1 ? 'dia' : 'dias'}</small></span>
              <span className="dl-t"><b>{TIPOS[p.tipo]?.e || '📁'} {p.titulo}</b><small>{TIPOS[p.tipo]?.t || 'Prazo do projeto'} · {fmtD(p.data)}{p.hora ? ' ' + p.hora : ''} · {areaInfo(p.area).e} {p.area || 'sem área'}{p.projeto && p.projeto !== p.titulo ? ' · ' + p.projeto : ''}</small></span>
            </li>))}</ul>
        </Section>
      )}

      {projAtivos.length > 0 && (
        <Section id="h-proj" title="Projetos" right={<Link to="/projetos">ver todos</Link>}>
          <div className="pgrid">{projAtivos.sort((a, b) => (a.prazo || '9999').localeCompare(b.prazo || '9999')).slice(0, 4).map(p => <ProjectCard key={p.id} p={p} />)}</div>
        </Section>
      )}

      {revisao && (
        <section className="card review">
          <p className="lbl">🗓️ Revisão da semana · {fmtD(revisao.ini)} a {fmtD(revisao.fim)}</p>
          <div className="rv-g">
            <span><b className="num">{revisao.score ?? '—'}{revisao.score != null && '%'}</b><small>pontuação média</small></span>
            <span><b className="num">{revisao.feitas}</b><small>tarefas feitas</small></span>
            <span><b className="num">{eur(revisao.gasto)}</b><small>gastos</small></span>
            <span><b className="num">{revisao.sonoMed ? `${Math.floor(revisao.sonoMed / 60)}h${String(revisao.sonoMed % 60).padStart(2, '0')}` : '—'}</b><small>sono médio</small></span>
          </div>
          <div className="row2" style={{ marginTop: 12 }}><button className="btn" type="button" onClick={() => nav('/assistente?q=' + encodeURIComponent('Resumo da semana'))}>Ver resumo</button><button className="btn primary" type="button" onClick={() => nav('/dia')}>Planear a semana</button></div>
        </section>
      )}

      <Section id="h-mapa" title={'Mapa de ' + MESES[+hoje.slice(5, 7) - 1]} right={(() => { const v = mapa.filter(x => x.score != null); return v.length ? `${v.filter(x => x.score >= 80).length} dias ≥ 80%` : '' })()}>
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
      {novo && <NewTaskSheet preset={novo} onClose={() => { setNovo(null); if (sp.has('nova')) setSp({}, { replace: true }) }} />}
    </>
  )
}
