import React from 'react'
import { createRoot } from 'react-dom/client'
import './style.css'

type Employee = { id: string; name: string; absent: boolean }
type Task = { id: string; site: string; zone: string; start: string; end: string; required_skill: string; assigned_to: string | null; escalated: boolean; description: string }
type Event = { id: string; time: string; title: string; detail: string }
type Demo = { date: string; employees: Employee[]; tasks: Task[]; events: Event[]; stats: { total: number; assigned: number; open: number; escalated: number; coverage: number } }

function sessionId() {
  const key = 'vuoroflow-session-v1'
  const saved = localStorage.getItem(key)
  if (saved && /^[0-9a-f-]{36}$/i.test(saved)) return saved
  const created = crypto.randomUUID()
  localStorage.setItem(key, created)
  return created
}

function App() {
  const [demo, setDemo] = React.useState<Demo | null>(null)
  const [error, setError] = React.useState('')
  const [filter, setFilter] = React.useState<'kaikki' | 'avoin' | 'eskaloitu'>('kaikki')

  React.useEffect(() => {
    fetch('/api/demo', { headers: { 'X-Demo-Session': sessionId() } })
      .then(async response => { if (!response.ok) throw new Error('Päivän tietoja ei voitu ladata.'); return response.json() as Promise<Demo> })
      .then(setDemo)
      .catch(() => setError('Päivän tietoja ei voitu ladata. Tarkista yhteys ja yritä uudelleen.'))
  }, [])

  const employeeName = (id: string | null) => demo?.employees.find(e => e.id === id)?.name ?? 'Ei nimetty'
  const tasks = demo?.tasks.filter(t => filter === 'kaikki' || (filter === 'avoin' ? !t.assigned_to && !t.escalated : t.escalated)) ?? []

  return <div className="shell">
    <aside className="sidebar"><div className="brand"><span className="brand-mark">▦</span><div><strong>vuoro<span>flow</span></strong><small>TYÖNJOHDON DEMO</small></div></div><div className="nav-label">TYÖTILA</div><div className="nav-item">▣ &nbsp; Päivän työvuorot</div><p className="sidebar-foot">● &nbsp; ERILLINEN DEMOYMPÄRISTÖ<br/><br/>Kaikki nimet ja kohteet ovat kuvitteellisia.</p></aside>
    <main className="main"><div className="eyebrow">SIIVOUSPALVELUIDEN TOIMINNANOHJAUS &nbsp; / &nbsp; TYÖVUOROT</div><h1>Päivän työvuorot<span>.</span></h1><p className="subtitle">Maanantai 30.11.2026 &nbsp; • &nbsp; Helsingin alue &nbsp; • &nbsp; Simuloitu työpäivä</p>
      <div className="intro"><div className="arrow">→</div><div><strong>Työnjohdon tilannekuva</strong><p>Seitsemän kuvitteellista siivouskäyntiä. Päivän muutokset näkyvät tässä, kun työnkulku otetaan käyttöön.</p></div></div>
      {error && <div className="error" role="alert">{error} <button onClick={() => location.reload()}>Yritä uudelleen</button></div>}
      {!demo && !error && <div className="loading" role="status">Ladataan päivän työvuoroja…</div>}
      {demo && <><section className="stats" aria-label="Päivän tunnusluvut"><div className="stat"><span>Työvuoroja yhteensä</span><strong>{demo.stats.total}</strong><small>Suunnitellut siivouskäynnit</small></div><div className="stat"><span>Kattavuus</span><strong>{demo.stats.coverage} %</strong><small>{demo.stats.assigned} / {demo.stats.total} vuoroa miehitetty</small></div><div className="stat"><span>Avoimet vuorot</span><strong>{demo.stats.open}</strong><small>Odottaa työntekijää</small></div><div className="stat"><span>Eskaloidut</span><strong>{demo.stats.escalated}</strong><small>Vaatii työnjohdon ratkaisun</small></div></section>
      <div className="content"><section className="panel visits"><div className="panel-head"><div><div className="eyebrow">AIKATAULU</div><h2>Siivouskäynnit <small>({tasks.length})</small></h2></div></div><div className="filters" aria-label="Suodata käyntejä"><button className={filter === 'kaikki' ? 'active' : ''} onClick={() => setFilter('kaikki')}>Kaikki</button><button className={filter === 'avoin' ? 'active' : ''} onClick={() => setFilter('avoin')}>Avoimet {demo.stats.open}</button><button className={filter === 'eskaloitu' ? 'active' : ''} onClick={() => setFilter('eskaloitu')}>Eskaloidut {demo.stats.escalated}</button></div><div className="task-list">{tasks.length === 0 && <p className="empty">Tässä näkymässä ei ole käyntejä.</p>}{tasks.map(t => <div className="task" key={t.id}><div className="time">{t.start}<small>{t.end}</small></div><div className="task-main"><strong>{t.site}</strong><small>{t.zone} &nbsp; • &nbsp; {t.required_skill === 'erikois' ? 'Erikoissiivous' : 'Perussiivous'}</small></div><div className="task-right"><span className={'badge ' + (t.escalated ? 'red' : t.assigned_to ? '' : 'amber')}>{t.escalated ? 'Eskaloitu' : t.assigned_to ? 'Varattu' : 'Avoin'}</span><small>{employeeName(t.assigned_to)}</small></div></div>)}</div></section>
      <section className="panel detail"><div className="panel-head"><div><div className="eyebrow">TYÖNJOHDON TYÖKALUT</div><h2>Vuoron tiedot</h2></div></div><div className="detail-body"><span className="muted">KOHDE T1</span><h2>{demo.tasks[0].site}</h2><p>{demo.tasks[0].description}</p><div className="detail-grid"><div><small>TYÖAIKA</small><strong>{demo.tasks[0].start}–{demo.tasks[0].end}</strong></div><div><small>ALUE</small><strong>{demo.tasks[0].zone}</strong></div><div><small>VAADITTU OSAAMINEN</small><strong>Perussiivous</strong></div><div><small>VASTUUHENKILÖ</small><strong>{employeeName(demo.tasks[0].assigned_to)}</strong></div></div><p className="notice">Työvuorojen muutokset ja sijaisvalinta lisätään seuraavassa vaiheessa.</p></div></section></div>
      <section className="panel history"><div className="panel-head"><div><div className="eyebrow">JÄLJITETTÄVYYS</div><h2>Tapahtumaloki</h2></div></div>{demo.events.map(e => <div className="event" key={e.id}><time>{e.time}</time><div><strong>{e.title}</strong><p>{e.detail}</p></div></div>)}</section></>}
      <footer>VuoroFlow DEMO &nbsp; / &nbsp; Ei tuotantokäyttöön</footer>
    </main></div>
}

createRoot(document.getElementById('root')!).render(<App />)
