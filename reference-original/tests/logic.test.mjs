import test from 'node:test';
import assert from 'node:assert/strict';
import { createInitialState } from '../src/data.mjs';
import { minutes, travelBuffer, getStats, getCandidates, evaluateCandidate, simulateAbsence, assignTask, escalateTask } from '../src/logic.mjs';

test('seed data starts with seven covered cleaning visits', () => {
  const stats = getStats(createInitialState());
  assert.deepEqual({ total: stats.total, assigned: stats.assigned, open: stats.open, escalated: stats.escalated, coverage: stats.coverage }, { total: 7, assigned: 7, open: 0, escalated: 0, coverage: 100 });
});
test('absence opens all shifts belonging to absent worker', () => {
  const state = simulateAbsence(createInitialState());
  assert.equal(state.employees.find(e => e.id === 'e1').absent, true);
  assert.equal(state.tasks.filter(t => t.assignedTo === null).length, 2);
  assert.equal(getStats(state).open, 2);
  assert.equal(getStats(state).coverage, 71);
});
test('the normal cleaning task offers two qualified non-conflicting candidates', () => {
  const state = simulateAbsence(createInitialState());
  const candidates = getCandidates(state, 't1');
  assert.deepEqual(candidates.eligible.map(c => c.employee.id), ['e2', 'e3']);
  assert.equal(candidates.unavailable.find(c => c.employee.id === 'e4').reason, 'Aikatauluristiriita tai siirtymäaika ei riitä.');
  assert.equal(candidates.unavailable.find(c => c.employee.id === 'e6').reason, 'Työ ei mahdu työvuoroon.');
});
test('the specialized cleaning task has no eligible replacements', () => {
  const state = simulateAbsence(createInitialState());
  assert.equal(getCandidates(state, 't2').eligible.length, 0);
});
test('assigning an eligible worker changes coverage and writes an audit event', () => {
  const state = assignTask(simulateAbsence(createInitialState()), 't1', 'e2');
  assert.equal(state.tasks.find(t => t.id === 't1').assignedTo, 'e2');
  assert.equal(getStats(state).open, 1);
  assert.equal(getStats(state).coverage, 86);
  assert.equal(state.selectedTaskId, 't2');
  assert.match(state.events.at(-1).title, /Mika Korpi/);
});
test('invalid assignments are prevented, even if called outside the UI', () => {
  const state = simulateAbsence(createInitialState());
  assert.throws(() => assignTask(state, 't1', 'e4'), /Aikatauluristiriita/);
  assert.throws(() => assignTask(state, 't2', 'e2'), /erikoisosaaminen/);
  assert.throws(() => assignTask(state, 't1', 'e1'), /poissa/);
});
test('escalated tasks remain uncovered and cannot be assigned without reconsideration', () => {
  const state = escalateTask(assignTask(simulateAbsence(createInitialState()), 't1', 'e2'), 't2');
  const stats = getStats(state);
  assert.deepEqual({ open: stats.open, escalated: stats.escalated, assigned: stats.assigned }, { open: 0, escalated: 1, assigned: 6 });
  assert.throws(() => assignTask(state, 't2', 'e2'), /Työ ei ole avoin/);
});
test('time parsing and travel buffers use documented assumptions', () => {
  assert.equal(minutes('08:30'), 510);
  assert.equal(travelBuffer('Pasila', 'Pasila'), 10);
  assert.equal(travelBuffer('Pasila', 'Kallio'), 20);
  assert.throws(() => minutes('25:10'), /Virheellinen/);
});
test('travel buffer prevents back-to-back work in another area', () => {
  const state = simulateAbsence(createInitialState());
  const job = { ...state.tasks[0], start: '10:30', end: '10:45', zone: 'Kallio' };
  const mika = state.employees.find(e => e.id === 'e2');
  assert.equal(evaluateCandidate(state, job, mika).eligible, false);
});
