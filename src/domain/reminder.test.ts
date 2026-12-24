import assert from 'node:assert/strict';
import { test } from 'node:test';
import { backupDue } from './reminder.ts';

const entries = [{ date: '2026-11-20' }, { date: '2026-10-01' }];

test('asks for a backup 30 days after the last one', () => {
  assert.equal(backupDue({ lastBackup: '2026-11-22' }, entries, '2026-12-22'), true);
  assert.equal(backupDue({ lastBackup: '2026-11-23' }, entries, '2026-12-22'), false);
});

test('counts from the first entry when there is no backup', () => {
  assert.equal(backupDue({}, entries, '2026-10-30'), false);
  assert.equal(backupDue({}, entries, '2026-10-31'), true);
  assert.equal(backupDue({}, [], '2026-12-22'), false);
});

test('stays away for 7 days after ×, and always when it is turned off', () => {
  assert.equal(backupDue({ reminderHidden: '2026-12-16' }, entries, '2026-12-22'), false);
  assert.equal(backupDue({ reminderHidden: '2026-12-15' }, entries, '2026-12-22'), true);
  assert.equal(backupDue({ reminder: 'off' }, entries, '2026-12-22'), false);
});
