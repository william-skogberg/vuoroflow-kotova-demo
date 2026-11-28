import { STORAGE_KEY, createInitialState } from './data.mjs';
import { taskStatus, getStats, getEmployee, getCandidates, simulateAbsence, assignTask, escalateTask, resetDemo } from './logic.mjs';

const icons = {
  calendar: '<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4M17 3v4M3 10h18"/></svg>',
  check: '<svg viewBox="0 0 24 24"><path d="m5 12 4 4L19 6"/></svg>',
  warning: '<svg viewBox="0 0 24 24"><path d="M12 3 2.7 19a2 2 0 0 0 1.8 3h15a2 2 0 0 0 1.8-3L12 3Z"/><path d="M12 9v5M12 18h.01"/></svg>',
  people: '<svg viewBox="0 0 24 24"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/></svg>',
  clock: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
  arrow: '<svg viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
};
const el = id => document.getElementById(id);
const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
const skillName = skill => skill === 'erikois' ? 'Erikoissiivous' : 'Perussiivous';
let state = loadState();
let filter = 'all';
let toastTimer;

function loadState() {
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (stored?.version === 1 && Array.isArray(stored.tasks) && Array.isArray(stored.employees) && Array.isArray(stored.events)) return stored;
  } catch { /* Storage may be disabled or corrupted; use a clean in-memory demo. */ }
  return createInitialState();
}
function persist() { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch { /* In-memory demo still works. */ } }
function showToast(message) {
  const toast = el('toast');
  toast.textContent = message;
  toast.classList.add('visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('visible'), 3100);
}
function changeState(updater, successMessage) {
  try {
    state = updater(state);
    persist();
    render();
    if (successMessage) showToast(successMessage);
  } catch (error) { showToast(error instanceof Error ? error.message : 'Toiminto epäonnistui.'); }
}
function renderScenario(stats) {
  let heading, body, icon, kind = '';
  if (!state.absenceSimulated) {
    heading = 'Kokeile oikeaa työnjohdon tilannetta';
    body = 'Aloita simuloimalla Aino Laineen sairauspoissaolo. Kaksi työtehtävää vapautuu: toiselle löytyy sijainen, toinen vaatii eskaloinnin.';
    icon = icons.arrow;
  } else if (stats.open > 0) {
    kind = 'warning';
    heading = `${stats.open} avointa siivouskäyntiä odottaa ratkaisua`;
    body = 'Valitse avoin työ vasemmalta, tarkista sijaisvaihtoehdot ja tee sijoitus. Jos sopivaa sijaista ei ole, eskaloi työ työnjohdolle.';
    icon = icons.warning;
  } else {
    kind = 'success';
    heading = 'Poikkeustilanne käsitelty!';
    body = stats.escalated ? 'Sijainen on vahvistettu ja erikoisosaamista vaativa työ eskaloitu. Eskalointi vaatii edelleen työnjohdon manuaalisen päätöksen.' : 'Kaikille töille on löytynyt sijainen.';
    icon = icons.check;
  }
  const step1 = state.absenceSimulated ? 'done' : '';
  const step2 = state.events.some(e => e.kind === 'success') ? 'done' : state.absenceSimulated ? 'current' : '';
  const step3 = state.tasks.some(t => t.escalated) ? 'done' : state.events.some(e => e.kind === 'success') ? 'current' : '';
  el('scenario').className = `scenario ${kind}`;
  el('scenario').innerHTML = `<div class="scenario-icon">${icon}</div><div class="scenario-content"><strong>${escapeHtml(heading)}</strong><p>${escapeHtml(body)}</p></div><div class="scenario-steps" aria-label="Demon vaiheet"><span class="step ${step1}"><i>${step1 ? '✓' : '1'}</i> Poissaolo</span><span class="step ${step2}"><i>${step2 === 'done' ? '✓' : '2'}</i> Sijainen</span><span class="step ${step3}"><i>${step3 === 'done' ? '✓' : '3'}</i> Eskalointi</span></div>`;
  const absenceButton = el('absence-button');
  absenceButton.disabled = state.absenceSimulated;
  absenceButton.innerHTML = `${state.absenceSimulated ? icons.check + ' Poissaolo kirjattu' : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v18M3 12h18"/></svg> Simuloi sairauspoissaolo'}`;
}
function renderStats(stats) {
  const values = [
    ['Työvuoroja yhteensä', stats.total, 'Suunniteltua siivouskäyntiä', icons.calendar, ''],
    ['Kattavuus', `${stats.coverage} %`, `${stats.assigned} / ${stats.total} vuoroa miehitetty`, icons.check, 'teal'],
    ['Avoimet vuorot', stats.open, 'Odottaa uutta työntekijää', icons.clock, 'amber'],
    ['Eskaloidut', stats.escalated, `${stats.present} / ${state.employees.length} työntekijää paikalla`, icons.warning, 'rose'],
  ];
  el('stats').innerHTML = values.map(([label, value, note, icon, tone]) => `<div class="stat" data-tone="${tone}"><div class="stat-top"><span>${label}</span><span class="stat-icon">${icon}</span></div><div class="stat-number">${value}</div><div class="stat-note">${escapeHtml(note)}</div></div>`).join('');
  el('side-exceptions').textContent = stats.open + stats.escalated;
  el('filter-open').textContent = stats.open;
  el('filter-escalated').textContent = stats.escalated;
  el('task-count').textContent = `(${stats.total})`;
}
function renderTasks() {
  const labels = { assigned: 'Varattu', open: 'Avoin', escalated: 'Eskaloitu' };
  const tasks = state.tasks.filter(task => filter === 'all' || taskStatus(task) === filter).sort((a,b) => a.start.localeCompare(b.start));
  el('task-list').innerHTML = tasks.length ? tasks.map(task => {
    const status = taskStatus(task);
    const employee = getEmployee(state, task.assignedTo);
    return `<button type="button" class="task ${state.selectedTaskId === task.id ? 'is-active' : ''}" data-action="select-task" data-task="${escapeHtml(task.id)}" aria-pressed="${state.selectedTaskId === task.id}">
      <span class="task-time">${escapeHtml(task.start)}<small>${escapeHtml(task.end)}</small></span>
      <span class="task-desc"><strong>${escapeHtml(task.site)}</strong><span class="task-meta"><span>${escapeHtml(task.zone)}</span><span class="bullet"></span><span>${skillName(task.requiredSkill)}</span>${task.priority === 'Korkea' ? '<span class="bullet"></span><span>Korkea prioriteetti</span>' : ''}</span></span>
      <span class="task-aside"><span class="status ${status}">${labels[status]}</span><span class="assigned-name">${employee ? escapeHtml(employee.name) : status === 'escalated' ? 'Vaatii päätöksen' : 'Ei työntekijää'}</span></span>
    </button>`;
  }).join('') : '<div class="empty-list">Tässä näkymässä ei ole siivouskäyntejä.</div>';
  document.querySelectorAll('[data-filter]').forEach(button => {
    button.classList.toggle('active', button.dataset.filter === filter);
    button.setAttribute('aria-pressed', String(button.dataset.filter === filter));
  });
}
function detailsHeader(task) {
  const status = taskStatus(task);
  const labels = { assigned: 'Varattu', open: 'Avoin vuoro', escalated: 'Eskaloitu' };
  return `<div class="site-topline"><span class="site-eyebrow">KOHDE ${escapeHtml(task.id.toUpperCase())}</span><span class="status ${status}">${labels[status]}</span></div><h3 class="site-title">${escapeHtml(task.site)}</h3><p class="site-desc">${escapeHtml(task.description)}</p><div class="info-grid"><div><div class="info-label">TYÖAIKA</div><div class="info-value">${escapeHtml(task.start)}–${escapeHtml(task.end)}</div></div><div><div class="info-label">ALUE</div><div class="info-value">${escapeHtml(task.zone)}</div></div><div><div class="info-label">VAADITTU OSAAMINEN</div><div class="info-value">${skillName(task.requiredSkill)}</div></div><div><div class="info-label">PRIORITEETTI</div><div class="info-value">${escapeHtml(task.priority)}</div></div></div>`;
}
function renderDetails() {
  const task = state.tasks.find(item => item.id === state.selectedTaskId) || state.tasks[0];
  if (!task) { el('details').innerHTML = '<p>Ei vuoroja.</p>'; return; }
  const status = taskStatus(task);
  let section = '';
  if (status === 'assigned') {
    const employee = getEmployee(state, task.assignedTo);
    section = `<h4 class="divider-title">Vastuuhenkilö</h4><div class="employee-current"><span class="avatar">${escapeHtml(employee?.initials || '?')}</span><div><strong>${escapeHtml(employee?.name || 'Tuntematon')}</strong><p>Työvuoro ${escapeHtml(employee?.shiftStart || '')}–${escapeHtml(employee?.shiftEnd || '')} · ${skillName(task.requiredSkill)}</p></div><span class="status assigned" style="margin-left:auto">Vahvistettu</span></div><div class="help-note">${state.absenceSimulated ? 'Sijaisjärjestely huomioi päällekkäisyydet, siirtymäajan ja osaamisvaatimuksen.' : 'Aloita poikkeustilanteen kokeilu painamalla yläreunan ”Simuloi sairauspoissaolo” -painiketta.'}</div>`;
  } else if (status === 'open') {
    const options = getCandidates(state, task.id);
    const candidateHtml = options.eligible.map((entry,index) => `<div class="candidate"><div class="avatar">${escapeHtml(entry.employee.initials)}</div><div class="candidate-content"><strong>${escapeHtml(entry.employee.name)}</strong> ${index === 0 ? '<span class="recommended">SUOSITUS</span>' : ''}<p>${escapeHtml(entry.reason)} · ${escapeHtml(entry.employee.shiftStart)}–${escapeHtml(entry.employee.shiftEnd)}</p></div><button type="button" class="candidate-button" data-action="assign" data-task="${escapeHtml(task.id)}" data-employee="${escapeHtml(entry.employee.id)}">Valitse ${icons.arrow}</button></div>`).join('');
    section = options.eligible.length ? `<h4 class="divider-title">Sopivat sijaiset <span style="font-size:10px;color:#9ca9b2;font-weight:700">(${options.eligible.length})</span></h4><div class="candidate-list">${candidateHtml}</div><div class="help-note">Sijaiset on rajattu osaamisen, työajan, muiden käyntien ja arvioidun siirtymäajan perusteella. Suositus suosii saman alueen käyntejä.</div>` : `<div class="warning-box"><strong>Yhtään sopivaa sijaista ei löytynyt</strong><p>Työn vaatima osaaminen, muut varaukset tai työajat estävät sijoituksen. Järjestelmä ei tee epäkelpoa automaattista varausta.</p></div>`;
    if (options.unavailable.length) {
      const blocked = options.unavailable.slice(0, options.eligible.length ? 2 : 4);
      section += `<p class="muted-label">Miksi muut eivät sovi?</p>${blocked.map(entry => `<div class="unavailable-row"><b>${escapeHtml(entry.employee.name)}</b><span>${escapeHtml(entry.reason)}</span></div>`).join('')}`;
    }
    section += `<button class="button ${options.eligible.length ? 'button-outline' : 'button-primary'} escalate-button" type="button" data-action="escalate" data-task="${escapeHtml(task.id)}">${icons.warning} ${options.eligible.length ? 'Eskaloi ilman sijoitusta' : 'Eskaloi työnjohdolle'}</button>`;
  } else {
    section = `<div class="completed-mark"><div class="large-check">${icons.warning}</div><h3>Poikkeama eskaloitu</h3><p>Työ on merkitty työnjohdon manuaalista käsittelyä vaativaksi. Sitä ei ole virheellisesti merkitty miehitetyksi.</p></div><div class="warning-box rose"><strong>Seuraava toimenpide</strong><p>Työnjohto tarkistaa esimerkiksi lisäresurssin, asiakasaikataulun tai erikoisosaajan saatavuuden. Demo ei lähetä oikeita ilmoituksia.</p></div>`;
  }
  el('details').innerHTML = detailsHeader(task) + section;
}
function renderLog() {
  el('event-log').innerHTML = [...state.events].reverse().map(event => `<div class="event"><span class="event-time">${escapeHtml(event.time)}</span><span class="event-dot ${escapeHtml(event.kind)}"></span><div><strong>${escapeHtml(event.title)}</strong><p>${escapeHtml(event.detail)}</p></div></div>`).join('');
}
function render() { const stats = getStats(state); renderScenario(stats); renderStats(stats); renderTasks(); renderDetails(); renderLog(); }

document.addEventListener('click', event => {
  const button = event.target.closest('button[data-action],button[data-filter]');
  if (!button) return;
  if (button.dataset.filter) { filter = button.dataset.filter; renderTasks(); return; }
  const { action, task, employee } = button.dataset;
  if (action === 'reset') { filter = 'all'; changeState(() => resetDemo(), 'Demo palautettu alkutilaan.'); }
  if (action === 'absence') changeState(s => simulateAbsence(s), 'Poissaolo kirjattu. Tarkista kaksi avointa vuoroa.');
  if (action === 'select-task') { state.selectedTaskId = task; persist(); renderTasks(); renderDetails(); }
  if (action === 'assign') { filter = 'all'; changeState(s => assignTask(s, task, employee), 'Sijainen vahvistettu.'); }
  if (action === 'escalate') { filter = 'all'; changeState(s => escalateTask(s, task), 'Työ eskaloitu työnjohdolle.'); }
  if (action === 'go-tasks') { filter = 'all'; renderTasks(); el('tasks-section').scrollIntoView({ behavior: 'smooth', block: 'start' }); }
  if (action === 'go-exceptions') { filter = getStats(state).open > 0 ? 'open' : 'escalated'; renderTasks(); el('tasks-section').scrollIntoView({ behavior: 'smooth', block: 'start' }); }
  if (action === 'go-log') el('log-section').scrollIntoView({ behavior: 'smooth', block: 'start' });
});
render();
