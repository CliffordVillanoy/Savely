import assert from 'node:assert/strict';
import { test } from 'node:test';
import { dueReminders, duesIn, payment, paymentTiming, timing, type Plan } from '../domain/dues.ts';
import { readPlans, storePlan } from './dues.ts';
import { open } from './test-database.ts';
import { insertEntry, readEntries } from './entries.ts';
import { replaceAll } from './backup.ts';

const internet: Plan = { id: 1, name: 'Internet', kind: 'Bill', first: '2027-01-01', count: 1, cents: 169900, paid: {} };
const phone: Plan = { ...internet, name: 'Phone', kind: 'Installment', id: 2, cents: 250000, count: 2 };
const now = new Date(2026,11,28);

test('scheduled months clamp to February without drifting and stop after final installment', () => {
  const plans = [{ ...phone, count: 3, first: '2028-01-31' }];
  assert.equal(duesIn(plans, '2028-02')[0].date, '2028-02-29');
  assert.equal(duesIn(plans, '2028-03')[0].date, '2028-03-31');
  assert.deepEqual(duesIn(plans, '2028-04'), []);
  assert.deepEqual(duesIn(plans, '2027-12'), []);
  assert.equal(duesIn([{ ...internet, count: 0, first: '2026-12-31' }], '2027-02')[0].date, '2027-02-28');
});

test('all deadlines cross the year at local 8 AM, respect overrides and group by date', () => {
  const result = dueReminders([internet, phone], [3,1,0], false, now);
  assert.deepEqual(result.slice(0,3).map(r => [r.at.getDate(), r.at.getHours(), r.title]), [
    [29,8,'Due in 3 days'], [31,8,'Due tomorrow'], [1,8,'Due today'],
  ]);
  assert.equal(result[0].body, '2 payments · ₱4,199 total');
  assert.equal(result[0].data.plan, 0);
  assert.equal(timing([1,3]), '3 days and 1 day before');
  assert.equal(dueReminders([{ ...phone, alerts: [] }], [1], false, now).length, 0);
  assert.equal(dueReminders([{ ...phone, alerts: [3] }], [1], false, now)[0].title, 'Due in 3 days');
});

test('paid items drop out, undo restores them, private reminders never contain labels or amounts', () => {
  const first = payment(phone,'2027-01','2026-12-30');
  const done = payment(first,'2027-02','2027-02-01');
  assert.deepEqual(dueReminders([done], [1], false, now), []);
  assert.equal(dueReminders([first,internet],[1],false,now)[0].body,'Internet bill · ₱1,699');
  assert.equal(dueReminders([payment(done,'2027-01')],[1],false,now)[0].body,'Phone installment · ₱2,500');
  assert.deepEqual(dueReminders([phone,internet],[1],true,now).map(r => r.body),[
    '2 payments · Tap to review','1 payment · Tap to review',
  ]);
});

test('creating, paying and undoing never changes Wallet and restoring old records keeps Dues', () => {
  const {db} = open();
  insertEntry(db, { type:'expense', date:'2026-12-31', cents:150000, label:'Rent' });
  const before = readEntries(db);
  storePlan(db,{...internet,id:0});
  storePlan(db,payment(internet,'2027-01','2026-12-29'));
  assert.equal(readPlans(db)[0].paid['2027-01'],'2026-12-29');
  storePlan(db,payment(readPlans(db)[0],'2027-01'));
  assert.deepEqual(readEntries(db),before);
  replaceAll(db,{ entries:before, bills:[], goals:[] });
  assert.deepEqual(readPlans(db),[internet]);
});

for (const plan of [internet, phone]) {
  test(plan.kind + ' timing distinguishes unpaid and recorded dates, including backdating', () => {
    const [due] = duesIn([plan],'2027-01');
    for (const days of [0,1,5,6,24]) {
      const asOf = '2027-01-' + String(days+1).padStart(2,'0');
      const duration = days === 1 ? '1 day' : days + ' days';
      assert.deepEqual(paymentTiming(due.date,asOf,false), {
        late: days > 0,
        title: days ? 'Overdue · ' + duration : 'Due today',
        detail: days === 0 ? 'Payment is due today.' : days === 1 ? 'This payment was due yesterday.' :
          'This payment was due ' + duration + ' ago.',
      });
      assert.deepEqual(paymentTiming(due.date,asOf,true), {
        late: days > 0,
        title: days ? 'Paid ' + duration + ' after the due date.' : 'Paid on the due date.',
      });
    }
    const [backdated] = duesIn([payment(plan,'2027-01',due.date)],'2027-01');
    assert.equal(paymentTiming(due.date,backdated.paid!,true)?.title,'Paid on the due date.');
    assert.equal(paymentTiming(due.date,'2026-12-31',true),undefined);
    assert.equal(paymentTiming(due.date,'2026-12-31',false),undefined);
  });
}

test('timing counts local calendar days across year, leap day and clock changes', () => {
  for (const [start,end,n] of [
    ['2026-12-31','2027-01-01',1], ['2028-02-28','2028-03-01',2],
    ['2026-03-07','2026-03-09',2], ['2026-10-31','2026-11-02',2],
    ['2026-12-23','2027-01-28',36],
  ] as const) {
    assert.equal(paymentTiming(start,end,false)?.title,'Overdue · ' + n + (n === 1 ? ' day' : ' days'));
  }
});

test('month focus retains earlier history and closes on the final paid installment', () => {
  const started = payment(phone,'2027-01','2027-01-05');
  const [feb] = duesIn([started],'2027-02');
  assert.equal(feb.paid,undefined);
  assert.equal(feb.plan.paid['2027-01'],'2027-01-05');
  assert.equal(paymentTiming(feb.date,'2027-02-08',false)?.title,'Overdue · 7 days');
  const done = payment(started,'2027-02','2027-02-08');
  assert.equal(Object.keys(done.paid).length,done.count);
  assert.deepEqual(duesIn([done],'2027-03'),[]);
});
