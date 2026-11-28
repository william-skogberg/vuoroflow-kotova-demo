import React from 'react'
import { createRoot } from 'react-dom/client'
import './style.css'

type Employee = { id: string; name: string; absent: boolean }
type Task = { id: string; site: string; zone: string; start: string; end: string; required_skill: string; assigned_to: string | null; escalated: boolean; description: string }
type Event = { id: string; time: string; title: string; detail: string }
type Demo = { employees: Employee[]; tasks: Task[]; events: Event[]; stats: { total: number; assigned: number; open: number; escalated: number; coverage: number } }
type Candidate = { employee: Employee; reason: string; score: number | null }
type Candidates = { eligible: Candidate[]; unavailable: Candidate[] }

function sessionId() {
  const key = 'vuoroflow-session-v1'
  const saved = localStorage.getItem(key)
  if (saved && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(saved)) return saved
  const created = crypto.randomUUID()
  localStorage.setItem(key, created)
  return created
}

async function api<T>(path: string, method = 'GET', body?: object): Promise<T> {
  const response = await fetch(path, {
    method,
    headers: { 'X-Demo-Session': sessionId(), ...(body ? { 'Content-Type': 'application/json' } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  })
  if (!response.ok) {
    let message = 'Pyyntö epäonnistui. Yritä uudelleen.'
    try { const data = await response.json(); if (typeof data.detail === 'string') message = data.detail } catch { /* Generic Finnish error. */ }
    throw new Error(message)
  }
  return response.json() as Promise<T>
}

function App() {
  const [demo, setDemo] = React.useState<Demo | null>(null)
  const [selected, setSelected] = React.useState('t1')
  const [candidates, setCandidates] = React.useState<Candidates | null>(null)
  const [error, setError] = React.useState('')
  const [notice, setNotice] = React.useState('')
  const [busy, setBusy] = React.useState(false)
  const [filter, setFilter] = React.useState<'kaikki' | 'avoin' | 'eskaloitu'>('kaikki')

  React.useEffect(() => { api<Demo>('/api/demo').then(setDemo).catch(e => setError(e.message)) }, [])
  const task = demo?.tasks.find(item => item.id === selected)
  const open = Boolean(task && !task.assigned_to && !task.escalated)
  React.useEffect(() => {
    if (!open) { setCandidates(null); return }
    let active = true
    setCandidates(null)
    api<Candidates>(`/api/demo/tasks/${selected}/candidates`)
      .then(value => { if (active) setCandidates(value) })
      .catch(e => { if (active) setError(e.message) })
    return () => { active = false }
  }, [demo, selected, open])

  async function change(path: string, body?: object, message?: string) {
    setBusy(true); setError(''); setNotice('')
    try {
      const next = await api<Demo>(path, 'POST', body)
      setDemo(next)
      if (message) setNotice(message)
      if (path.endsWith('/reset')) { setSelected('t1'); setFilter('kaikki') }
      else if (path.endsWith('/absences')) setSelected('t1')
      else if (path.endsWith('/assign')) setSelected('t2')
    } catch (e) { setError(e instanceof Error ? e.message : 'Pyyntö epäonnistui.') }
    finally { setBusy(false) }
  }

  const employeeName = (id: string | null) => demo?.employees.find(e => e.id === id)?.name ?? 'Ei nimetty'
  const tasks = demo?.tasks.filter(item => filter === 'kaikki' || (filter === 'avoin' ? !item.assigned_to && !item.escalated : item.escalated)) ?? []

  return <div className="shell">
    <aside className="sidebar"><div className="brand"><span className="brand-mark">▦</span><div><strong>vuoro<span>flow</span></strong><small>TYÖNJOHDON DEMO</small></div></div><div className="nav-label">TYÖTILA</div><div className="nav-item">▣ &nbsp; Päivän työvuorot</div><p className="sidebar-foot">● &nbsp; ERILLINEN DEMOYMPÄRISTÖ<br/><br/>Kaikki nimet ja kohteet ovat kuvitteellisia.</p></aside>
    <main className="main"><div className="eyebrow">SIIVOUSPALVELUIDEN TOIMINNANOHJAUS &nbsp; / &nbsp; TYÖVUOROT</div><div className="topline"><div><h1>Päivän työvuorot<span>.</span></h1><p className="subtitle">Maanantai 30.11.2026 &nbsp; • &nbsp; Helsingin alue &nbsp; • &nbsp; Simuloitu työpäivä</p></div><div className="top-actions"><button className="secondary" disabled={busy || !demo} onClick={() => change('/api/demo/reset', undefined, 'Demo palautettu alkutilaan.')}>Palauta demo</button><button className="primary" disabled={busy || !demo || demo.employees[0].absent} onClick={() => change('/api/demo/absences', { employee_id: 'e1' }, 'Ainon poissaolo merkitty. Kaksi käyntiä vapautui.')}>{busy ? 'Tallennetaan…' : 'Simuloi sairauspoissaolo'}</button></div></div>
      <div className="intro"><div className="arrow">→</div><div><strong>Kokeile oikeaa työnjohdon tilannetta</strong><p>Simuloi Ainon poissaolo, valitse Kide-toimistolle sijainen ja eskaloi Puro-laboratorio.</p></div><div className="steps">1 Poissaolo &nbsp; 2 Sijainen &nbsp; 3 Eskalointi</div></div>
      {error && <div className="error" role="alert">{error} <button onClick={() => location.reload()}>Lataa uudelleen</button></div>}
      {notice && <div className="success" role="status">{notice}</div>}
      {!demo && !error && <div className="loading" role="status">Ladataan päivän työvuoroja…</div>}
      {demo && <><section className="stats" aria-label="Päivän tunnusluvut"><div className="stat"><span>Työvuoroja yhteensä</span><strong>{demo.stats.total}</strong><small>Suunnitellut siivouskäynnit</small></div><div className="stat"><span>Kattavuus</span><strong>{demo.stats.coverage} %</strong><small>{demo.stats.assigned} / {demo.stats.total} vuoroa miehitetty</small></div><div className="stat"><span>Avoimet vuorot</span><strong>{demo.stats.open}</strong><small>Odottaa työntekijää</small></div><div className="stat"><span>Eskaloidut</span><strong>{demo.stats.escalated}</strong><small>Vaatii työnjohdon ratkaisun</small></div></section>
      <div className="content"><section className="panel visits"><div className="panel-head"><div><div className="eyebrow">AIKATAULU</div><h2>Siivouskäynnit <small>({tasks.length})</small></h2></div></div><div className="filters" aria-label="Suodata käyntejä"><button className={filter === 'kaikki' ? 'active' : ''} onClick={() => setFilter('kaikki')}>Kaikki</button><button className={filter === 'avoin' ? 'active' : ''} onClick={() => setFilter('avoin')}>Avoimet {demo.stats.open}</button><button className={filter === 'eskaloitu' ? 'active' : ''} onClick={() => setFilter('eskaloitu')}>Eskaloidut {demo.stats.escalated}</button></div><div className="task-list">{tasks.length === 0 && <p className="empty">Tässä näkymässä ei ole käyntejä.</p>}{tasks.map(item => <button className={'task ' + (selected === item.id ? 'selected' : '')} key={item.id} onClick={() => setSelected(item.id)} aria-pressed={selected === item.id}><div className="time">{item.start}<small>{item.end}</small></div><div className="task-main"><strong>{item.site}</strong><small>{item.zone} &nbsp; • &nbsp; {item.required_skill === 'erikois' ? 'Erikoissiivous' : 'Perussiivous'}</small></div><div className="task-right"><span className={'badge ' + (item.escalated ? 'red' : item.assigned_to ? '' : 'amber')}>{item.escalated ? 'Eskaloitu' : item.assigned_to ? 'Varattu' : 'Avoin'}</span><small>{employeeName(item.assigned_to)}</small></div></button>)}</div></section>
      <section className="panel detail"><div className="panel-head"><div><div className="eyebrow">TYÖNJOHDON TYÖKALUT</div><h2>Vuoron tiedot</h2></div></div>{task && <div className="detail-body"><span className="muted">KOHDE {task.id.toUpperCase()}</span><h2>{task.site}</h2><p>{task.description}</p><div className="detail-grid"><div><small>TYÖAIKA</small><strong>{task.start}–{task.end}</strong></div><div><small>ALUE</small><strong>{task.zone}</strong></div><div><small>VAADITTU OSAAMINEN</small><strong>{task.required_skill === 'erikois' ? 'Erikoissiivous' : 'Perussiivous'}</strong></div><div><small>VASTUUHENKILÖ</small><strong>{employeeName(task.assigned_to)}</strong></div></div>
        {open ? <div className="candidate-section"><h3>Sijaisvaihtoehdot</h3><p>Kelpoisuus perustuu osaamiseen, työvuoroon ja yksinkertaistettuun siirtymäaikaan.</p>{!candidates && <p role="status">Haetaan sijaisia…</p>}{candidates?.eligible.map(item => <div className="candidate" key={item.employee.id}><div><strong>{item.employee.name}</strong><small>{item.reason}</small></div><button className="primary" disabled={busy} onClick={() => change(`/api/demo/tasks/${task.id}/assign`, { employee_id: item.employee.id }, `${item.employee.name} vahvistettu sijaiseksi.`)}>Valitse sijaiseksi</button></div>)}{candidates?.eligible.length === 0 && <p className="no-candidates">Sopivaa sijaista ei löytynyt. Työ vaatii työnjohdon ratkaisun.</p>}{candidates && <details><summary>Miksi muut eivät sovi?</summary>{candidates.unavailable.map(item => <div className="reason" key={item.employee.id}><strong>{item.employee.name}</strong><span>{item.reason}</span></div>)}</details>}<button className="escalate" disabled={busy} onClick={() => change(`/api/demo/tasks/${task.id}/escalate`, { note: 'Sopivaa sijaista ei löydy.' }, `${task.site} eskaloitu työnjohdolle.`)}>Eskaloi työnjohdolle</button></div> : <p className={'notice ' + (task.escalated ? 'unresolved' : '')}>{task.escalated ? 'Työ on eskaloitu ja edelleen miehittämättä. Työnjohto ratkaisee tilanteen.' : 'Vuoro on miehitetty. Valitse avoin käynti käsitelläksesi poikkeaman.'}</p>}</div>}</section></div>
      <section className="panel history"><div className="panel-head"><div><div className="eyebrow">JÄLJITETTÄVYYS</div><h2>Tapahtumaloki</h2></div></div>{[...demo.events].reverse().map(event => <div className="event" key={event.id}><time>{event.time}</time><div><strong>{event.title}</strong><p>{event.detail}</p></div></div>)}</section></>}
      <footer>VuoroFlow DEMO &nbsp; / &nbsp; Ei tuotantokäyttöön</footer>
    </main></div>
}

createRoot(document.getElementById('root')!).render(<App />)
