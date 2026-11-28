import { createInitialState } from './data.mjs';

export function minutes(value) {
  const match = /^(\d{2}):(\d{2})$/.exec(value);
  if (!match) throw new Error('Virheellinen kellonaika');
  const h = Number(match[1]);
  const m = Number(match[2]);
  if (h > 23 || m > 59) throw new Error('Virheellinen kellonaika');
  return 60 * h + m;
}

export function travelBuffer(zoneA, zoneB) {
  // Explicitly a simplified demo assumption, not real driving-time data.
  return zoneA === zoneB ? 10 : 20;
}

export function taskStatus(task) {
  if (task.escalated) return 'escalated';
  return task.assignedTo ? 'assigned' : 'open';
}

export function getEmployee(state, id) {
  return state.employees.find(employee => employee.id === id) || null;
}

export function getStats(state) {
  const total = state.tasks.length;
  const assigned = state.tasks.filter(t => taskStatus(t) === 'assigned').length;
  const open = state.tasks.filter(t => taskStatus(t) === 'open').length;
  const escalated = state.tasks.filter(t => taskStatus(t) === 'escalated').length;
  const present = state.employees.filter(e => !e.absent).length;
  return { total, assigned, open, escalated, present, coverage: total ? Math.round(100 * assigned / total) : 100 };
}

export function evaluateCandidate(state, task, employee) {
  if (!employee || !task) return { eligible: false, reason: 'Tietoja ei löytynyt.' };
  if (employee.absent) return { eligible: false, reason: 'Työntekijä on poissa.' };
  if (!employee.skills.includes(task.requiredSkill)) {
    return { eligible: false, reason: 'Vaadittu erikoisosaaminen puuttuu.' };
  }
  const start = minutes(task.start);
  const end = minutes(task.end);
  if (start >= end) return { eligible: false, reason: 'Vuoron aikaväli on virheellinen.' };
  if (start < minutes(employee.shiftStart) || end > minutes(employee.shiftEnd)) {
    return { eligible: false, reason: 'Työ ei mahdu työvuoroon.' };
  }
  const current = state.tasks.filter(other => other.id !== task.id && other.assignedTo === employee.id);
  for (const other of current) {
    const otherStart = minutes(other.start);
    const otherEnd = minutes(other.end);
    const buffer = travelBuffer(other.zone, task.zone);
    if (start < otherEnd + buffer && otherStart < end + buffer) {
      return { eligible: false, reason: 'Aikatauluristiriita tai siirtymäaika ei riitä.' };
    }
  }
  const currentMinutes = current.reduce((sum, item) => sum + minutes(item.end) - minutes(item.start), 0);
  const sameZone = current.some(item => item.zone === task.zone);
  const score = Math.round(100 + (sameZone ? 30 : 0) - currentMinutes / 20);
  return {
    eligible: true,
    reason: sameZone ? 'Sama alue kuin toisessa kohteessa' : 'Vapaa ja osaaminen riittää',
    score,
    currentMinutes,
  };
}

export function getCandidates(state, taskId) {
  const task = state.tasks.find(item => item.id === taskId);
  if (!task) return { eligible: [], unavailable: [] };
  const evaluated = state.employees.map(employee => ({
    employee,
    ...evaluateCandidate(state, task, employee),
  }));
  return {
    eligible: evaluated.filter(item => item.eligible).sort((a, b) => b.score - a.score || a.employee.name.localeCompare(b.employee.name)),
    unavailable: evaluated.filter(item => !item.eligible),
  };
}

function appendEvent(state, event) {
  return { ...state, events: [...state.events, { id: `event-${state.events.length + 1}`, ...event }] };
}

export function simulateAbsence(state, employeeId = 'e1') {
  const employee = getEmployee(state, employeeId);
  if (!employee) throw new Error('Työntekijää ei löydy.');
  if (employee.absent) throw new Error('Poissaolo on jo merkitty.');
  const affected = state.tasks.filter(task => task.assignedTo === employeeId);
  const next = {
    ...state,
    absenceSimulated: true,
    employees: state.employees.map(e => e.id === employeeId ? { ...e, absent: true } : e),
    tasks: state.tasks.map(task => task.assignedTo === employeeId ? { ...task, assignedTo: null, escalated: false } : task),
    selectedTaskId: affected[0]?.id || state.selectedTaskId,
  };
  return appendEvent(next, {
    time: '06:55', kind: 'warning', title: `${employee.name}: sairauspoissaolo`,
    detail: `${affected.length} työtehtävää vapautui uudelleenjärjesteltäväksi.`,
  });
}

export function assignTask(state, taskId, employeeId) {
  const task = state.tasks.find(item => item.id === taskId);
  const employee = getEmployee(state, employeeId);
  if (!task || !employee) throw new Error('Työtä tai työntekijää ei löydy.');
  if (taskStatus(task) !== 'open') throw new Error('Työ ei ole avoin.');
  const check = evaluateCandidate(state, task, employee);
  if (!check.eligible) throw new Error(`Sijoittaminen ei onnistu: ${check.reason}`);
  const next = {
    ...state,
    tasks: state.tasks.map(t => t.id === taskId ? { ...t, assignedTo: employeeId, escalated: false } : t),
  };
  const nextOpen = next.tasks.find(t => taskStatus(t) === 'open');
  next.selectedTaskId = nextOpen?.id || taskId;
  return appendEvent(next, {
    time: '07:01', kind: 'success', title: `Sijainen vahvistettu: ${employee.name}`,
    detail: `${task.site} ${task.start}–${task.end} siirrettiin sijaiselle.`,
  });
}

export function escalateTask(state, taskId) {
  const task = state.tasks.find(item => item.id === taskId);
  if (!task) throw new Error('Työtä ei löydy.');
  if (taskStatus(task) !== 'open') throw new Error('Vain avoimen työn voi eskaloida.');
  const next = {
    ...state,
    tasks: state.tasks.map(item => item.id === taskId ? { ...item, escalated: true } : item),
  };
  const nextOpen = next.tasks.find(t => taskStatus(t) === 'open');
  next.selectedTaskId = nextOpen?.id || taskId;
  return appendEvent(next, {
    time: '07:04', kind: 'warning', title: 'Työ eskaloitu työnjohdolle',
    detail: `${task.site}: ei automaattisesti sopivaa sijaista. Vaatii manuaalisen ratkaisun.`,
  });
}

export function resetDemo() { return createInitialState(); }
