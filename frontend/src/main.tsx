import React from 'react'
import { createRoot } from 'react-dom/client'
import { api, type Candidate, type Candidates, type Demo, type Visit } from './api'
import { Icon } from './Icon'
import './style.css'

type Filter = 'kaikki' | 'avoin' | 'eskaloitu'
const stepNames = ['Poissaolo', 'Sijaisen valinta', 'Poikkeaman käsittely', 'Varahenkilön tarkistus', 'Lopputulos']

function stageOf(demo: Demo) {
  if (!demo.employees.find(e => e.id === 'e1')?.absent) return 0
  if (!demo.tasks.find(t => t.id === 't1')?.assigned_to) return 1
  const puro = demo.tasks.find(t => t.id === 't2')
  if (puro?.assigned_to) return 4
  if (!puro?.escalated) return 2
  return 3
}

function Status({ visit }: { visit: Visit }) {
  const kind = visit.escalated ? 'escalated' : visit.assigned_to ? 'assigned' : 'open'
  const label = visit.escalated ? 'Edellyttää päätöstä' : visit.assigned_to ? 'Miehitetty' : 'Vailla tekijää'
  return <span className={'status status-' + kind}><span className="status-dot" />{label}</span>
}

function ScenarioGuide({ stage, demo, busy, onAbsence, onFocus, onReset }: {
  stage: number; demo: Demo; busy: boolean; onAbsence: () => void; onFocus: (id: string) => void; onReset: () => void
}) {
  const title = [
    'Ainon poissaolo muuttaa päivän suunnitelman.',
    'Kide-toimisto tarvitsee sijaisen.',
    'Puro-laboratorio jää ilman pätevää tekijää.',
    'Yksi käynti odottaa vielä työnjohdon ratkaisua.',
    'Kaikki päivän käynnit on miehitetty.',
  ][stage]
  const description = [
    'Ilmoita poissaolo. Näet heti, mitkä kaksi käyntiä vapautuvat ja miten kattavuus muuttuu.',
    'Kaksi käyntiä vapautui. Vertaa sopivia työntekijöitä ja vahvista sijainen Kide-toimistoon.',
    'Erikoissiivous vaatii perehdytyksen. Siirrä ratkaisematon käynti työnjohdon käsittelyyn.',
    'Puro-laboratorio on eskaloitu ja yhä miehittämättä. Tarkista varahenkilön saatavuus ennen sijoituspäätöstä. Tarkistus on demosimulaatio.',
    (demo.employees.find(e => e.id === demo.tasks.find(t => t.id === 't1')?.assigned_to)?.name ?? 'Sijainen') + ' hoitaa Kide-toimiston ja ' + (demo.employees.find(e => e.id === demo.tasks.find(t => t.id === 't2')?.assigned_to)?.name ?? 'Varahenkilö') + ' Puro-laboratorion. Avoimia tai eskaloituja käyntejä ei ole.',
  ][stage]
  return <section className="scenario" aria-labelledby="scenario-title">
    <div className="scenario-top"><span className="scenario-kicker"><Icon name="spark" size={17} /> OHJATTU TILANNE</span><span className="scenario-count">Vaihe {stage + 1} / 5</span></div>
    <div className="scenario-grid"><div className="scenario-copy"><h2 id="scenario-title">{title}</h2><p>{description}</p>
      {stage === 0 && <button className="button button-primary scenario-action" disabled={busy} onClick={onAbsence}><Icon name="person" size={18} />{busy ? 'Tallennetaan…' : 'Ilmoita Ainon poissaolo'}<Icon name="arrow" size={18} /></button>}
      {stage === 1 && <button className="button button-primary scenario-action" onClick={() => onFocus('t1')}>Näytä Kide-toimiston sijaiset <Icon name="arrow" size={18} /></button>}
      {stage === 2 && <button className="button button-primary scenario-action" onClick={() => onFocus('t2')}>Näytä Puro-laboratorion tilanne <Icon name="arrow" size={18} /></button>}
      {stage === 3 && <><div className="scenario-result"><strong>1 sijainen vahvistettu</strong><span>1 käynti edelleen ilman tekijää</span><b>{demo.stats.coverage} % kattavuus</b></div><button className="button button-primary scenario-action" onClick={() => onFocus('t2')}>Ratkaise Puro-laboratorion käynti <Icon name="arrow" size={18} /></button></>}
      {stage === 4 && <div className="scenario-result"><strong>2 sijaispäätöstä vahvistettu</strong><strong>{demo.stats.assigned} / {demo.stats.total} käyntiä miehitetty</strong><b>{demo.stats.coverage} % kattavuus</b><button className="text-button" disabled={busy} onClick={onReset}><Icon name="refresh" size={16} /> Aloita tilanne alusta</button></div>}
    </div><ol className="progress" aria-label="Tilanteen eteneminen">{stepNames.map((name, index) => <li className={index < stage ? 'done' : index === stage ? 'current' : ''} key={name} aria-current={index === stage ? 'step' : undefined}><span className="progress-number">{index < stage ? <Icon name="check" size={15} /> : index + 1}</span><span>{name}</span></li>)}</ol></div>
  </section>
}

function Metrics({ demo }: { demo: Demo }) {
  return <section className="metrics" aria-label="Päivän tilanne">
    <div className="metric metric-main"><span>Käyntien kattavuus</span><strong>{demo.stats.coverage} %</strong><small>{demo.stats.assigned} / {demo.stats.total} käyntiä miehitetty</small><div className="meter" aria-hidden="true"><span style={{ width: demo.stats.coverage + '%' }} /></div></div>
    <div className="metric"><span>Sijaista odottavat käynnit</span><strong>{demo.stats.open}</strong><small>{demo.stats.open ? 'Sijainen tai muu ratkaisu puuttuu' : demo.stats.escalated ? 'Eskaloinnit lasketaan erikseen' : 'Ei odottavia sijoituksia'}</small></div>
    <div className="metric"><span>Työnjohdon päätöstä odottavat</span><strong>{demo.stats.escalated}</strong><small>{demo.stats.escalated ? 'Eskaloitu, edelleen ilman tekijää' : 'Ei ratkaisemattomia käyntejä'}</small></div>
    <div className="metric"><span>Päivän käynnit</span><strong>{demo.stats.total}</strong><small>Helsingin alueella</small></div>
  </section>
}

function VisitList({ demo, stage, selected, filter, onFilter, onSelect }: {
  demo: Demo; stage: number; selected: string | null; filter: Filter; onFilter: (f: Filter) => void; onSelect: (id: string) => void
}) {
  const name = (id: string | null) => demo.employees.find(e => e.id === id)?.name ?? 'Ei nimetty'
  const visible = demo.tasks.filter(v => filter === 'kaikki' || (filter === 'avoin' ? !v.assigned_to && !v.escalated : v.escalated))
  const urgency = (v: Visit) => v.escalated ? 1 : v.assigned_to ? 2 : 0
  const sorted = [...visible].sort((a, b) => urgency(a) - urgency(b) || a.start.localeCompare(b.start))
  return <section className="panel visit-panel" aria-labelledby="visits-heading">
    <div className="panel-heading"><div><span className="section-label">PÄIVÄN TYÖT</span><h2 id="visits-heading">Siivouskäynnit <span className="heading-count">{demo.stats.total}</span></h2></div><span className="panel-caption">Ma 30.11.2026</span></div>
    <div className="filter-bar" role="group" aria-label="Suodata käyntejä">
      <button aria-pressed={filter === 'kaikki'} className={filter === 'kaikki' ? 'active' : ''} onClick={() => onFilter('kaikki')}>Kaikki <span>{demo.stats.total}</span></button>
      <button aria-pressed={filter === 'avoin'} className={filter === 'avoin' ? 'active' : ''} onClick={() => onFilter('avoin')}>Sijaista vailla <span>{demo.stats.open}</span></button>
      <button aria-pressed={filter === 'eskaloitu'} className={filter === 'eskaloitu' ? 'active' : ''} onClick={() => onFilter('eskaloitu')}>Eskaloidut <span>{demo.stats.escalated}</span></button>
    </div>
    <ul className="visit-list">{sorted.map(v => <li key={v.id}><button className={'visit-row ' + (selected === v.id ? 'selected ' : '') + (stage > 0 && (v.id === 't1' || v.id === 't2') && (!v.assigned_to || v.escalated) ? 'affected ' : '') + (v.escalated ? 'escalated' : !v.assigned_to ? 'open' : '')} aria-pressed={selected === v.id} onClick={() => onSelect(v.id)}>
      <span className="visit-time">{v.start}<small>{v.end}</small></span>
      <span className="visit-info"><strong>{v.site}</strong><small>{v.zone} · {v.required_skill === 'erikois' ? 'Erikoissiivous' : 'Perussiivous'}</small></span>
      <span className="visit-state"><Status visit={v} /><small>{v.assigned_to ? name(v.assigned_to) : v.escalated ? 'Ei nimetty' : 'Sijoitus odottaa'}</small></span>
    </button></li>)}</ul>
    {!visible.length && <p className="empty-state">Tässä näkymässä ei ole käyntejä.</p>}
  </section>
}

function CandidateList({ site, candidates, pending, onChoose, onConfirm, onCancel, busy }: {
  site: string; candidates: Candidates; pending: Candidate | null; onChoose: (c: Candidate) => void; onConfirm: () => void; onCancel: () => void; busy: boolean
}) {
  if (pending) return <div className="confirmation" role="group" aria-label="Vahvista sijainen"><span className="section-label">VAHVISTA PÄÄTÖS</span><h3>{pending.employee.name} kohteeseen {site}?</h3><p>{pending.reason} Sijoitus tehdään vasta, kun vahvistat päätöksen.</p><div className="confirmation-actions"><button id="confirm-candidate" className="button button-primary" disabled={busy} onClick={onConfirm}>{busy ? 'Vahvistetaan…' : 'Vahvista sijainen'}</button><button className="button button-quiet" disabled={busy} onClick={onCancel}>Peruuta</button></div></div>
  return <><div className="candidate-intro"><h3>Sopivat sijaiset</h3><p>Järjestys perustuu alueeseen ja nykyiseen työmäärään. Työnjohto vahvistaa valinnan.</p></div>
    <div className="candidate-list">{candidates.eligible.map((c, index) => <div className={'candidate ' + (index === 0 ? 'recommended' : '')} key={c.employee.id}><span className="candidate-avatar" aria-hidden="true">{c.employee.name.split(' ').map(part => part[0]).join('')}</span><span className="candidate-info"><strong>{c.employee.name}{index === 0 && <span className="recommend-label">Suositeltu</span>}</strong><small>{c.reason}</small></span><button id={'candidate-' + c.employee.id} className="button button-outline" disabled={busy} onClick={() => onChoose(c)}>Valitse</button></div>)}</div>
    <details className="unavailable"><summary>Miksi muut työntekijät eivät sovi?</summary>{candidates.unavailable.map(c => <div className="unavailable-row" key={c.employee.id}><strong>{c.employee.name}</strong><span>{c.reason}</span></div>)}</details>
  </>
}

function WorkPanel({ demo, stage, visit, candidates, candidateError, pending, busy, onChoose, onConfirm, onCancel, onRetry, onEscalate, onCheckStandby, onAssignStandby }: {
  demo: Demo; stage: number; visit: Visit | undefined; candidates: Candidates | null; candidateError: string; pending: Candidate | null; busy: boolean
  onChoose: (c: Candidate) => void; onConfirm: () => void; onCancel: () => void; onRetry: () => void; onEscalate: (id: string) => void; onCheckStandby: () => void; onAssignStandby: () => void
}) {
  const name = (id: string | null) => demo.employees.find(e => e.id === id)?.name ?? 'Ei nimetty'
  const sara = demo.employees.find(e => e.id === demo.standby.employee_id)
  return <section className="panel work-panel" id="work-panel" aria-labelledby="work-heading">
    <div className="panel-heading"><div><span className="section-label">{!visit && stage === 4 ? 'PÄIVÄN LOPPUTILANNE' : visit && (visit.assigned_to || visit.escalated) ? 'KÄYNNIN TILANNE' : 'SEURAAVA PÄÄTÖS'}</span><h2 id="work-heading">{visit ? visit.site : stage === 0 ? 'Valmistaudu poikkeamaan' : 'Tilanteen yhteenveto'}</h2></div>{visit && <Status visit={visit} />}</div>
    <div className="work-body">
      {!visit && stage === 0 && <div className="work-empty"><div className="work-icon"><Icon name="calendar" size={26} /></div><h3>Kaikki seitsemän käyntiä on miehitetty.</h3><p>Aino Laine on varattu Kide-toimistoon ja Puro-laboratorioon. Ilmoita hänen poissaolonsa yllä, niin näet vaikutukset heti.</p><div className="impact-preview"><span>Kide-toimisto <b>08:00–10:00</b></span><span>Puro-laboratorio <b>13:00–14:30</b></span></div></div>}
      {!visit && stage === 4 && <div className="outcome"><div className="outcome-icon"><Icon name="check" size={27} /></div><h3>Kaikki käynnit on miehitetty.</h3><p>Työnjohto vahvisti sijaisen Kide-toimistoon ja tarkisti varahenkilön saatavuuden ennen Puro-laboratorion erikoissiivouksen sijoitusta.</p><div className="outcome-list"><span><Icon name="check" size={18} /> Kide-toimisto · {name(demo.tasks.find(t => t.id === 't1')?.assigned_to ?? null)}</span><span><Icon name="check" size={18} /> Puro-laboratorio · {name(demo.tasks.find(t => t.id === 't2')?.assigned_to ?? null)}</span></div></div>}
      {visit && <><div className="visit-detail-top"><span className="detail-overline">KÄYNNIN TIEDOT</span><h3>{visit.site}</h3><p>{visit.description}</p></div><div className="detail-facts">
        <span><Icon name="clock" size={17} /><span><small>Ajankohta</small><strong>{visit.start}–{visit.end}</strong></span></span>
        <span><Icon name="pin" size={17} /><span><small>Alue</small><strong>{visit.zone}</strong></span></span>
        <span><Icon name="spark" size={17} /><span><small>Osaaminen</small><strong>{visit.required_skill === 'erikois' ? 'Erikoissiivous' : 'Perussiivous'}</strong></span></span>
        <span><Icon name="person" size={17} /><span><small>Tekijä</small><strong>{name(visit.assigned_to)}</strong></span></span>
      </div>
        {!visit.assigned_to && !visit.escalated && <div className="decision-area">
          {visit.required_skill === 'erikois' && <div className="issue-note"><Icon name="alert" size={20} /><div><strong>Erillinen perehdytys vaaditaan</strong><p>Vain pätevä työntekijä voidaan sijoittaa tähän käyntiin.</p></div></div>}
          {candidateError && <div className="inline-error" role="alert">{candidateError} <button className="text-button" onClick={onRetry}>Yritä uudelleen</button></div>}
          {!candidates && !candidateError && <p className="loading-inline" role="status">Haetaan sijaisvaihtoehtoja…</p>}
          {candidates && candidates.eligible.length > 0 && <CandidateList site={visit.site} candidates={candidates} pending={pending} onChoose={onChoose} onConfirm={onConfirm} onCancel={onCancel} busy={busy} />}
          {candidates && candidates.eligible.length === 0 && <><div className="no-candidates"><strong>Sopivaa sijaista ei löydy</strong><p>Kukaan käytettävissä oleva työntekijä ei täytä tämän käynnin osaamis- ja aikatauluvaatimuksia.</p></div><details className="unavailable"><summary>Katso työntekijäkohtaiset syyt</summary>{candidates.unavailable.map(c => <div className="unavailable-row" key={c.employee.id}><strong>{c.employee.name}</strong><span>{c.reason}</span></div>)}</details></>}
          {candidates?.eligible.length === 0 && <button className="button button-warning escalate-button" disabled={busy} onClick={() => onEscalate(visit.id)}><Icon name="alert" size={18} />{busy ? 'Eskaloidaan…' : 'Eskaloi työnjohdolle'}</button>}
        </div>}
        {visit.escalated && <><div className="issue-note unresolved"><Icon name="alert" size={20} /><div><strong>Eskaloitu · edelleen ilman tekijää</strong><p>Työnjohdon on sovittava käynnille erillinen ratkaisu. Eskalointi ei nosta kattavuutta.</p></div></div>
          {visit.id === 't2' && <div className="standby-area"><span className="section-label">SEURAAVA TOIMI</span><h3>Tarkista pätevä varahenkilö</h3><p>Varahenkilö ei ole mukana tavallisessa sijaislistassa. Saatavuus tarkistetaan erikseen ennen kuin työnjohto voi vahvistaa sijoituksen.</p>
            {demo.standby.status === 'unchecked' && <button className="button button-primary standby-action" disabled={busy} onClick={onCheckStandby}><Icon name="person" size={18} />{busy ? 'Tarkistetaan…' : 'Tarkista varahenkilö'}</button>}
            {demo.standby.status === 'available' && sara && <div className="standby-card"><div className="standby-card-top"><span className="candidate-avatar" aria-hidden="true">SL</span><div><span className="section-label">SAATAVUUS TARKISTETTU</span><strong>{sara.name}</strong></div><span className="standby-badge"><Icon name="check" size={15} /> Käytettävissä</span></div><p>Erikoissiivouksen osaaminen on varmistettu. Työvuoro {sara.shift_start}–{sara.shift_end} kattaa käynnin {visit.start}–{visit.end}. Lopullinen sijoitus tehdään vasta vahvistuksellasi.</p><button id="confirm-standby" className="button button-primary standby-action" disabled={busy} onClick={onAssignStandby}>{busy ? 'Vahvistetaan…' : 'Vahvista Saran sijoitus'}</button></div>}
            {demo.standby.status === 'unavailable' && <div className="standby-unavailable" role="status"><strong>Varahenkilö ei ole käytettävissä.</strong><p>Puro-laboratorio pysyy eskaloituna ja miehittämättä. Työnjohdon on järjestettävä muu ratkaisu.</p></div>}
            <p className="simulation-note">Demosimulaatio: tarkistus ei lähetä viestiä eikä käytä ulkoista palvelua.</p>
          </div>}
        </>}
        {visit.assigned_to && <div className="assigned-note"><Icon name="check" size={20} /><span>Käynti on miehitetty: {name(visit.assigned_to)}.</span></div>}
      </>}
    </div>
  </section>
}

function ActivityLog({ demo }: { demo: Demo }) {
  return <section className="panel activity-panel" aria-labelledby="activity-heading"><div className="panel-heading"><div><span className="section-label">TAPAHTUMAT</span><h2 id="activity-heading">Mitä on tehty?</h2></div><span className="panel-caption">Nykyinen demosessio</span></div><ol className="activity-list">{[...demo.events].reverse().map(e => <li key={e.id}><time>{e.time}</time><span className={'activity-mark ' + e.kind} /><div><strong>{e.title}</strong><p>{e.detail}</p></div></li>)}</ol></section>
}

function App() {
  const [demo, setDemo] = React.useState<Demo | null>(null)
  const [selected, setSelected] = React.useState<string | null>(null)
  const [filter, setFilter] = React.useState<Filter>('kaikki')
  const [candidateResult, setCandidateResult] = React.useState<{ visitId: string; data: Candidates } | null>(null)
  const [candidateFailure, setCandidateFailure] = React.useState<{ visitId: string; message: string } | null>(null)
  const [retryKey, setRetryKey] = React.useState(0)
  const [pending, setPending] = React.useState<Candidate | null>(null)
  const [error, setError] = React.useState('')
  const [notice, setNotice] = React.useState('')
  const [noticeWarning, setNoticeWarning] = React.useState(false)
  const [busy, setBusy] = React.useState(false)

  React.useEffect(() => { api<Demo>('/api/demo').then(setDemo).catch(e => setError(e.message)) }, [])
  const stage = demo ? stageOf(demo) : 0
  const activeId = stage === 1 ? 't1' : stage === 2 || stage === 3 ? 't2' : null
  const visit = demo?.tasks.find(t => t.id === (selected ?? activeId))
  const open = Boolean(visit && !visit.assigned_to && !visit.escalated)
  const candidates = candidateResult && candidateResult.visitId === visit?.id ? candidateResult.data : null
  const candidateError = candidateFailure && candidateFailure.visitId === visit?.id ? candidateFailure.message : ''
  React.useEffect(() => {
    if (pending) document.getElementById('confirm-candidate')?.focus()
  }, [pending])
  React.useEffect(() => {
    if (stage === 3 && demo?.standby.status === 'available') document.getElementById('confirm-standby')?.focus()
  }, [stage, demo?.standby.status])
  React.useEffect(() => {
    if (!open || !visit) { setCandidateResult(null); setCandidateFailure(null); return }
    let active = true
    setCandidateResult(null); setCandidateFailure(null)
    api<Candidates>('/api/demo/tasks/' + visit.id + '/candidates')
      .then(value => { if (active) setCandidateResult({ visitId: visit.id, data: value }) })
      .catch(e => { if (active) setCandidateFailure({ visitId: visit.id, message: e.message }) })
    return () => { active = false }
  }, [visit?.id, open, demo, retryKey])

  async function change(path: string, body?: object, message?: string) {
    setBusy(true); setError(''); setNotice('')
    try {
      const next = await api<Demo>(path, 'POST', body)
      setCandidateResult(null); setCandidateFailure(null)
      setDemo(next); setSelected(null); setPending(null); setFilter('kaikki')
      setNoticeWarning(path.endsWith('/escalate') || (path.endsWith('/standby/check') && next.standby.status === 'unavailable'))
      if (path.endsWith('/standby/check') && next.standby.status === 'unavailable') setNotice('Varahenkilö ei ole käytettävissä. Käynti pysyy eskaloituna.')
      else if (message) setNotice(message)
    } catch (e) { setError(e instanceof Error ? e.message : 'Pyyntö epäonnistui. Yritä uudelleen.') }
    finally { setBusy(false) }
  }
  function focus(id: string) {
    setSelected(id); setPending(null); setFilter('kaikki')
    document.getElementById('work-panel')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }
  function chooseFilter(next: Filter) { setFilter(next); setSelected(null); setPending(null) }
  function chooseVisit(id: string) {
    setSelected(id); setPending(null)
    if (window.innerWidth < 900) document.getElementById('work-panel')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }
  function cancelCandidate() {
    const id = pending?.employee.id
    setPending(null)
    if (id) requestAnimationFrame(() => document.getElementById('candidate-' + id)?.focus())
  }

  return <div className="app-shell"><header className="site-header"><div className="header-inner"><a className="brand" href="/" aria-label="VuoroFlow etusivu"><span className="brand-symbol"><Icon name="calendar" size={21} /></span><span>Vuoro<span>Flow</span><small>TYÖNJOHDON DEMO</small></span></a><span className="demo-label">Kuvitteellinen demoympäristö</span><button className="reset-button" disabled={busy || !demo} onClick={() => change('/api/demo/reset', undefined, 'Tilanne palautettu alkutilaan.')}><Icon name="refresh" size={16} /> Palauta demo</button></div></header>
    <main className="page"><div className="page-heading"><div><span className="section-label">HELSINGIN ALUE · MAANANTAI 30.11.2026</span><h1>Päivän työtilanne<span className="title-period">.</span></h1><p>Hallitse poissaolon vaikutukset ja varmista, ettei yksikään käynti jää huomaamatta.</p></div><div className="live-tag"><span /> Päivän tilanne</div></div>
      {error && <div className="global-error" role="alert"><Icon name="alert" size={19} /><span>{error}</span><button className="text-button" onClick={() => location.reload()}>Lataa tilanne uudelleen</button></div>}
      {notice && <div className={'global-notice' + (noticeWarning ? ' warning' : '')} role="status"><Icon name={noticeWarning ? 'alert' : 'check'} size={19} />{notice}</div>}
      {!demo && !error && <div className="loading-state" role="status">Ladataan päivän tilannetta…</div>}
      {demo && <><ScenarioGuide stage={stage} demo={demo} busy={busy} onAbsence={() => change('/api/demo/absences', { employee_id: 'e1' }, 'Ainon poissaolo ilmoitettu. Kaksi käyntiä tarvitsee uuden ratkaisun.')} onFocus={focus} onReset={() => change('/api/demo/reset', undefined, 'Tilanne palautettu alkutilaan.')} />
        <Metrics demo={demo} />
        <div className="dashboard-grid"><WorkPanel demo={demo} stage={stage} visit={visit} candidates={candidates} candidateError={candidateError} pending={pending} busy={busy} onChoose={setPending} onConfirm={() => pending && visit && change('/api/demo/tasks/' + visit.id + '/assign', { employee_id: pending.employee.id }, pending.employee.name + ' vahvistettu sijaiseksi.')} onCancel={cancelCandidate} onRetry={() => setRetryKey(key => key + 1)} onEscalate={id => change('/api/demo/tasks/' + id + '/escalate', { note: 'Sopivaa sijaista ei löydy.' }, (demo.tasks.find(t => t.id === id)?.site ?? 'Käynti') + ' eskaloitu työnjohdolle. Käynti on edelleen miehittämättä.')} onCheckStandby={() => change('/api/demo/tasks/t2/standby/check', undefined, 'Varahenkilön saatavuus tarkistettu demosimulaatiossa. Vahvista sijoitus erikseen.')} onAssignStandby={() => change('/api/demo/tasks/t2/standby/assign', { employee_id: demo.standby.employee_id }, 'Sara Lehto vahvistettu Puro-laboratorioon. Kaikki käynnit on miehitetty.')} />
          <VisitList demo={demo} stage={stage} selected={selected ?? activeId} filter={filter} onFilter={chooseFilter} onSelect={chooseVisit} /></div>
        <ActivityLog demo={demo} /></>}
      <footer>VuoroFlow · Kuvitteellinen työnjohdon demo · Ei oikeita henkilötietoja</footer>
    </main></div>
}

createRoot(document.getElementById('root')!).render(<App />)
