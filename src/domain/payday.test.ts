import assert from 'node:assert/strict';
import { test } from 'node:test';
import { nextPayday, period } from './payday.ts';

test('paydays roll through February, leap years, today, and year boundaries',() => {
  const twice = { frequency:'Twice a month', dates:['2026-12-15','2026-12-30'] } as const;
  const pay = { ...twice, dates:[...twice.dates] };
  assert.equal(period(pay,'2026-12-30').days,0);
  assert.equal(nextPayday(pay,'2026-12-31'),'2027-01-15');
  assert.equal(nextPayday(pay,'2027-02-17'),'2027-02-28');
  assert.equal(nextPayday({frequency:'Monthly',dates:['2027-01-31']},'2028-02-01'),'2028-02-29');
  assert.equal(nextPayday({frequency:'Weekly',dates:['2026-12-30']},'2026-12-31'),'2027-01-06');
  assert.equal(nextPayday({frequency:'Every two weeks',dates:['2026-12-30']},'2026-12-31'),'2027-01-13');
  assert.equal(nextPayday({frequency:'Custom dates',dates:pay.dates},'2026-12-31'),undefined);
});
