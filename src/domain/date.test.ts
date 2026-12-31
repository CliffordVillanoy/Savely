import assert from 'node:assert/strict';
import { test } from 'node:test';
import { addMonths, dayHeading, daysBetween, fullDate, monthName, shortDate, monthOf, startDate, toIsoDate } from './date.ts';

test('calendar differences ignore timezone transitions and retain direction', () => {
  // Samoa skipped a local midnight when its time zone changed in December 2011.
  assert.equal(daysBetween('2011-12-29', '2011-12-31'), 2);
  assert.equal(daysBetween('2028-03-01', '2028-02-28'), -2);
  assert.equal(daysBetween('2027-01-01', '2027-01-01'), 0);
});

test('steps months across a year end in both directions', () => {
  assert.equal(addMonths('2026-12', 1), '2027-01');
  assert.equal(addMonths('2027-01', -1), '2026-12');
});

test('stops at January 2000 and December 2100', () => {
  assert.equal(addMonths('2000-01', -1), '2000-01');
  assert.equal(addMonths('2100-12', 1), '2100-12');
});

test('writes months and day headings', () => {
  assert.equal(monthName('2026-12'), 'December 2026');
  assert.equal(dayHeading('2026-12-22'), 'Tuesday, December 22');
  assert.equal(monthOf('2026-12-22'), '2026-12');
  assert.equal(shortDate('2026-12-22'), 'Dec 22, 2026');
  assert.equal(fullDate('2026-12-22'), 'December 22, 2026');
});

test('uses the local calendar day, also just after midnight', () => {
  assert.equal(toIsoDate(new Date(2027, 0, 5, 0, 1)), '2027-01-05');
});

test('starts a new entry on today, or on the 1st of another month', () => {
  assert.equal(startDate('2026-12', '2026-12-22'), '2026-12-22');
  assert.equal(startDate('2026-11', '2026-12-22'), '2026-11-01');
});
