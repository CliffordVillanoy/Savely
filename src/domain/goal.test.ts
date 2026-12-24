import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  deleteGoalNote, deleteSavingNote, firstDue, goalProgress, moveProblem, neededPer, timeLeft, type Goal, type Period,
} from './goal.ts';

test('rounds the percent down', () => {
  assert.deepEqual(goalProgress(1000000, 999999), { left: 1, percent: 99 });
});

test('stops at 100 percent and nothing left when more than the price is saved', () => {
  assert.deepEqual(goalProgress(1000, 1500), { left: 0, percent: 100 });
});

test('is at zero without savings', () => {
  assert.deepEqual(goalProgress(1000, 0), { left: 1000, percent: 0 });
});

test('rounds the time left up to whole periods', () => {
  assert.equal(timeLeft(800000, 50000, 'week', '2026-12-22'), '16 weeks · Apr 2027');
  assert.equal(timeLeft(750001, 50000, 'week', '2026-12-22'), '16 weeks · Apr 2027');
});

test('uses the singular for one period', () => {
  assert.equal(timeLeft(100, 100, 'day', '2026-12-31'), '1 day · Jan 2027');
});

test('counts months from the current month, also on the 31st', () => {
  assert.equal(timeLeft(100, 100, 'month', '2027-01-31'), '1 month · Feb 2027');
});

test('leaves out the month from the year 2100 on', () => {
  assert.equal(timeLeft(1200, 1, 'month', '2026-12-22'), '1,200 months');
  assert.equal(timeLeft(999999999, 1, 'day', '2026-12-22'), '999,999,999 days');
});

test('says what deleting a goal takes with it', () => {
  const goal: Goal = { id: 1, name: 'New phone', price: 1000000, planned: 50000, period: 'week', savings: [] };
  assert.equal(deleteGoalNote(goal), '“New phone” will be deleted. You can’t undo this.');
  assert.equal(
    deleteGoalNote({ ...goal, savings: [{ id: 1, cents: 200000, date: '2026-12-22' }] }),
    '“New phone” and its ₱2,000 savings will be deleted. You can’t undo this.',
  );
});

test('names a deleted saving by its amount', () => {
  assert.equal(
    deleteSavingNote({ id: 1, cents: 50000, date: '2026-12-22' }),
    'This ₱500 saving will be deleted. You can’t undo this.',
  );
});

test('says why Extra cannot go to a goal, also when moved money is changed', () => {
  const goal = { id: 1, name: 'New phone', price: 1000, planned: 1, period: 'week' as const, savings: [{ id: 1, cents: 200, date: '2026-12-01' }] };
  assert.equal(moveProblem(800, { extra: 900, goal }), '');
  assert.equal(moveProblem(801, { extra: 900, goal }), 'New phone needs only ₱8');
  assert.equal(moveProblem(901, { extra: 900, goal }), 'You have ₱9 Extra');
  assert.equal(moveProblem(300, { extra: 100, goal, already: 200 }), '');
  assert.equal(moveProblem(301, { extra: 100, goal, already: 200 }), 'You have ₱3 Extra');
  assert.equal(moveProblem(100, { extra: 0, goal: { ...goal, price: 1 }, already: 200 }), ''); // less is always fine
});

test('spreads what is left over the whole periods before the target date, in whole pesos', () => {
  const need = (due: string, period: Period, left = 800000, today = '2026-12-22') => neededPer(left, due, period, today);
  assert.equal(need('2027-04-30', 'week'), 44500); // 129 days are 18 weeks
  assert.equal(need('2027-04-30', 'day'), 6300);
  assert.equal(need('2027-04-30', 'month'), 200000);
  assert.equal(need('2027-04-21', 'month'), 266700); // one day short of 4 months
  assert.equal(need('2026-12-25', 'week'), 800000); // less than a week: all of it
  assert.equal(need('2026-12-25', 'week', 999999999), 999999999); // never more than is left
  assert.equal(need('2027-02-28', 'month', 800000, '2027-01-31'), 800000);
});

test('starts the target date at the end of the month, four months from now', () => {
  assert.equal(firstDue('2026-12-22'), '2027-04-30');
  assert.equal(firstDue('2026-10-31'), '2027-02-28');
  assert.equal(firstDue('2100-11-05'), '2100-12-31');
});
