import assert from 'node:assert/strict';
import { test } from 'node:test';
import { packBackup, readBackup } from '../domain/backup.ts';
import { dueReminders, duesIn, type Plan } from '../domain/dues.ts';
import { spending } from '../domain/overview.ts';
import { expenseChoices, linkedDue, walletMatches } from '../domain/payments.ts';
import { walletMonth } from '../domain/wallet.ts';
import { replaceAll } from './backup.ts';
import { fillBills, insertBill, readBills } from './bills.ts';
import { readPlans, storePlan } from './dues.ts';
import { insertEntry, readEntries, updateEntry } from './entries.ts';
import { defaultSchedule, lastPayment, nextUnpaid, totalCount } from '../domain/schedule.ts';
import { changePayment, newSchedule, recordPayment, reversePayment, updateSchedule } from './payments.ts';
import { open } from './test-database.ts';

const bill: Plan = { id:0, name:'Internet', kind:'Bill', cents:169900, first:'2027-01-01', count:0, paid:{} };
const phone: Plan = { ...bill, name:'Phone', kind:'Installment', cents:250000, count:12 };
const expense = { type:'expense', icon:'Bills', label:'Internet', cents:169900, date:'2026-12-31' } as const;
const installment = { ...expense, icon:'Installments', label:'Phone', cents:250000 } as const;
function setup() {
  const { db } = open();
  insertEntry(db,{ type:'budget', cents:1480000, date:'2026-12-01', label:'Budget' });
  const state = () => ({ entries:readEntries(db), plans:readPlans(db) });
  const balance = () => walletMonth(readEntries(db),'2026-12').extra;
  const dues = () => duesIn(readPlans(db),'2027-01');
  return { db, state, balance, dues };
}

test('both directions, duplicate taps, early payment, reminders, Insights, restore and reversal', () => {
  const { db,state,balance,dues } = setup();
  storePlan(db,bill);
  storePlan(db,phone);
  assert.equal(balance(),1480000);
  const before = state();
  const due = walletMatches(before.plans,expense)[0];
  assert.equal(due.date,'2027-01-01');
  const request = { expense,due,origin:'wallet' } as const;
  recordPayment(db,before,request);
  assert.throws(() => recordPayment(db,before,request));
  assert.throws(() => recordPayment(db,state(),request));
  assert.equal(balance(),1310100);
  assert.equal(walletMatches(state().plans,expense)[0].paid,expense.date);
  assert.equal(dueReminders(state().plans,[1],false,new Date(2026,11,30))[0].body,'Phone installment · ₱2,500');
  recordPayment(db,state(),{expense:installment,due:dues()[1],origin:'dues'});
  assert.equal(balance(),1060100);
  assert.equal(spending(state().entries,'2026-12',expense.date).total,419900);
  assert.equal(spending(state().entries,'2027-01',expense.date).total,0);
  assert.equal(duesIn(state().plans,'2027-02')[1].paid,undefined);
  const json = packBackup({...state(), bills:[], goals:[]},expense.date);
  const data = readBackup(json)!;
  replaceAll(db,data);
  assert.equal(balance(),1060100);
  assert.equal(dues()[0].plan.links?.['2027-01'].origin,'wallet');
  const bad = JSON.parse(json);
  bad.plans.push(bad.plans[0]);
  assert.equal(readBackup(JSON.stringify(bad)),null);
  reversePayment(db,state(),dues()[0]);
  assert.equal(balance(),1060100);
  reversePayment(db,state(),dues()[1]);
  assert.equal(balance(),1310100);
  assert.ok(dues().every(d => !d.paid));
});

test('standalone expense is reassignable once, correction uses actual date and amount', () => {
  const { db,state,balance,dues } = setup();
  const result = recordPayment(db,state(),{expense:installment,origin:'wallet',dueDate:'2027-01-01'});
  assert.equal(balance(),1230000);
  assert.equal(dues()[0].plan.standalone,true);
  storePlan(db,phone);
  const existing = expenseChoices(state().plans,state().entries,dues()[1],expense.date).matches[0];
  recordPayment(db,state(),{expense:existing,existing,due:dues()[1],origin:'wallet'});
  assert.equal(dues().length,1);
  assert.equal(balance(),1230000);
  assert.equal(expenseChoices(state().plans,state().entries,dues()[0],expense.date).available.length,0);
  updateEntry(db,{...existing,date:'2027-01-02',cents:250050});
  assert.equal(balance(),1480000);
  const linked = linkedDue(state().plans,result.entryId)!;
  assert.equal(linked.date,'2027-01-01');
  assert.equal(linked.paid,'2027-01-02');
  assert.equal(linked.plan.links?.['2027-01'].cents,250050);
});

test('similar labels and legacy recurrence require review, mismatches never close the due', () => {
  const { db,state,dues,balance } = setup();
  storePlan(db,bill);
  const id = insertBill(db,{...expense,day:31,filled:'2026-12'});
  insertBill(db,{...expense,label:'Rent',day:31,filled:'2026-12'});
  insertEntry(db,expense,id);
  insertEntry(db,{...expense,cents:500});
  const due = dues()[0];
  const {matches} = expenseChoices(state().plans,state().entries,due,expense.date);
  assert.equal(matches.length,2);
  assert.throws(() => recordPayment(db,state(),{ expense, existing:matches[1], due,origin:'wallet' }));
  const before = balance();
  recordPayment(db,state(),{expense,existing:matches[0],due,origin:'wallet'});
  assert.deepEqual(expenseChoices(state().plans,state().entries,dues()[0],expense.date).available,[]);
  assert.equal(balance(),before);
  fillBills(db,'2027-01');
  assert.deepEqual(readBills(db).map(b => b.label),['Rent']);
  assert.equal(state().entries.at(-1)?.label,'Rent');
});

test('interrupted link rolls back the expense and schedule, retry and final installment count once', () => {
  const {db,state,dues} = setup();
  const before = state();
  db.execSync("CREATE TRIGGER fail BEFORE INSERT ON payments BEGIN SELECT RAISE(ABORT,'full'); END;");
  assert.throws(() => recordPayment(db,before,{expense,origin:'wallet'}));
  assert.deepEqual(state(),before);
  db.execSync('DROP TRIGGER fail');
  storePlan(db,{...phone,count:1});
  recordPayment(db,state(),{expense:installment,due:dues()[0],origin:'dues'});
  assert.equal(Object.keys(dues()[0].plan.paid).length,1);
  assert.deepEqual(dueReminders(state().plans,[0,1,3],false,new Date(2026,11,28)),[]);
});

test('explicit distinct payment never advances the installment again, even across restore', () => {
  const {db,state,dues} = setup();
  storePlan(db,phone);
  recordPayment(db,state(),{expense:installment,due:dues()[0],origin:'wallet'});
  const original = state();
  assert.equal(walletMatches(original.plans,installment,'2027-01-01')[0].paid,expense.date);
  recordPayment(db,original,{expense:installment,dueDate:'2027-01-01',origin:'wallet'});
  assert.throws(() => recordPayment(db,original,{expense:installment,origin:'wallet'}));
  const file = packBackup({...state(),bills:[],goals:[]},expense.date);
  replaceAll(db,readBackup(file)!);
  const [scheduled, standalone] = dues();
  assert.equal(Object.keys(scheduled.plan.paid).length,1);
  assert.equal(standalone.plan.standalone,true);
  assert.equal(state().entries.length,3);
  assert.equal(duesIn(state().plans,'2027-02').length,1);
  reversePayment(db,state(),standalone,true);
  assert.equal(state().entries.length,2);
  assert.equal(dues()[0].paid,expense.date);
});

test('historical paid flags stay expense-free and stale selections cannot acquire another link', () => {
  const {db,state,dues,balance} = setup();
  storePlan(db,{...bill,paid:{'2027-01':expense.date}});
  const file = packBackup({...state(),bills:[],goals:[]},expense.date);
  replaceAll(db,readBackup(file)!);
  assert.equal(dues()[0].paid,expense.date);
  assert.equal(balance(),1480000);
  assert.throws(() => recordPayment(db,state(),{expense,due:dues()[0],origin:'dues'}));
  storePlan(db,bill);
  storePlan(db,bill);
  insertEntry(db,expense);
  const existing = state().entries[1];
  const stale = state();
  recordPayment(db,stale,{expense,existing,due:dues()[1],origin:'wallet'});
  for (const snapshot of [stale,state()]) {
    assert.throws(() => recordPayment(db,snapshot,{expense,existing,due:dues()[2],origin:'wallet'}));
  }
  assert.equal(dues()[2].paid,undefined);
  assert.equal(balance(),1310100);
});

test('remaining months exclude the first payment and preserve month-end dates', () => {
  const schedule = defaultSchedule('2028-01-31','2028-01-31');
  assert.equal(schedule.next,'2028-02-29');
  assert.equal(lastPayment({...schedule,remaining:1}),'2028-02-29');
  assert.equal(lastPayment({...schedule,remaining:2}),'2028-03-31');
  assert.equal(lastPayment({...schedule,remaining:60}),'2033-01-31');
  for (const remaining of [0,-1,2.5,61]) assert.equal(lastPayment({...schedule,remaining}),undefined);
  assert.equal(lastPayment({next:'2100-12-01',remaining:2}),undefined);
});

for (const row of [expense,installment]) {
  test(row.icon + ' monthly save, restore, last occurrence and reminders', t => {
    t.mock.timers.enable({apis:['Date'],now:new Date(2026,11,31)});
    const {db,state,balance,dues} = setup();
    const schedule = {...defaultSchedule(row.date,row.date),remaining:1,alerts:[1] as [1]};
    const old = state();
    const request = { expense:row, schedule, origin:'wallet' } as const;
    recordPayment(db,old,request);
    assert.throws(() => recordPayment(db,old,request));
    assert.throws(() => recordPayment(db,state(),request));
    assert.equal(balance(),1480000-row.cents);
    assert.equal(duesIn(state().plans,'2026-12')[0].paid,row.date);
    assert.equal(dues()[0].paid,undefined);
    assert.equal(dues()[0].date,'2027-01-31');
    assert.equal(dueReminders(state().plans,[],false,new Date(2027,0,1))[0].at.getDate(),30);
    const json = packBackup({...state(),goals:[],bills:[]},row.date);
    replaceAll(db,readBackup(json)!);
    assert.equal(state().entries.length,2);
    assert.equal(dues()[0].number,2);
    recordPayment(db,state(),{expense:{...row,date:'2027-01-31'},due:dues()[0],origin:'dues'});
    const plan = state().plans[0];
    assert.equal(Object.keys(plan.paid).length,2);
    if (row.icon === 'Installments') {
      assert.equal(totalCount(plan),2);
      assert.equal(nextUnpaid(plan,row.date),undefined);
    } else assert.equal(nextUnpaid(plan,row.date)?.date,'2027-02-28');
  });

  test(row.icon + ' changing payment preserves both Wallet records, and rejects stale choices',t => {
    t.mock.timers.enable({apis:['Date'],now:new Date(2027,0,2)});
    const {db,state,dues,balance} = setup();
    storePlan(db,row.icon === 'Bills' ? bill : phone);
    recordPayment(db,state(),{expense:row,due:dues()[0],origin:'dues'});
    recordPayment(db,state(),{expense:{...row,date:'2026-12-27'},origin:'wallet'});
    const before = state();
    const old = dues()[0];
    const replacement = before.entries[2];
    const money = balance();
    changePayment(db,before,old,replacement);
    assert.deepEqual(state().entries,before.entries);
    assert.equal(balance(),money);
    assert.equal(dues()[0].paid,replacement.date);
    assert.throws(() => changePayment(db,before,old,replacement));
    assert.equal(state().plans.length,1);
    replaceAll(db,readBackup(packBackup({...state(),goals:[],bills:[]},row.date))!);
    reversePayment(db,state(),dues()[0]);
    assert.equal(dues()[0].paid,undefined);
    assert.equal(balance(),money);
    assert.equal(state().entries.length,3);
  });
}

test('reusing an existing rule leaves its next payment unpaid and preserves reminders',t => {
  t.mock.timers.enable({apis:['Date'],now:new Date(2026,11,31)});
  const {db,state,dues,balance} = setup();
  const id = storePlan(db,{...bill,alerts:[3]});
  recordPayment(db,state(),{expense,origin:'wallet',reuse:id,schedule:{next:'2027-01-18',remaining:1}});
  assert.equal(state().plans.length,1);
  assert.deepEqual(state().plans[0].alerts,[3]);
  assert.equal(dues()[0].paid,undefined);
  assert.equal(balance(),1310100);
});

test('reschedule and stop preserve paid history and arrears across backup',t => {
  t.mock.timers.enable({apis:['Date'],now:new Date(2027,2,15)});
  const {db,state,dues,balance} = setup();
  storePlan(db,phone);
  recordPayment(db,state(),{expense:installment,due:dues()[0],origin:'wallet'});
  updateSchedule(db,state(),state().plans[0],{next:'2027-04-23',remaining:6});
  assert.equal(duesIn(state().plans,'2027-04')[0].date,'2027-04-23');
  assert.equal(duesIn(state().plans,'2027-09')[0].number,9);
  assert.equal(duesIn(state().plans,'2027-10').length,0);
  updateSchedule(db,state(),state().plans[0]);
  replaceAll(db,readBackup(packBackup({...state(),bills:[],goals:[]},expense.date))!);
  assert.equal(dues()[0].paid,expense.date);
  assert.equal(duesIn(state().plans,'2027-02')[0].paid,undefined);
  assert.equal(duesIn(state().plans,'2027-03')[0].date,'2027-03-01');
  assert.equal(duesIn(state().plans,'2027-04').length,0);
  assert.equal(balance(),1230000);
});

test('legacy automatic bill becomes a paid monthly schedule only after explicit reuse', t => {
  t.mock.timers.enable({apis:['Date'],now:new Date(2026,11,31)});
  const {db,state,balance,dues} = setup();
  const id = insertBill(db,{...expense,day:31,filled:'2026-12'});
  insertEntry(db,expense,id);
  const request = { expense, schedule:defaultSchedule(expense.date,expense.date), origin:'wallet' } as const;
  assert.throws(() => recordPayment(db,state(),request));
  recordPayment(db,state(),{...request,existing:state().entries[1]});
  fillBills(db,'2027-01');
  assert.equal(dues()[0].paid,undefined);
  assert.equal(readBills(db).length,0);
  assert.equal(state().entries.length,2);
  assert.equal(balance(),1310100);
});

test('Dues creation cannot duplicate the same monthly rule or affect Wallet', () => {
  const {db,state,balance} = setup();
  newSchedule(db,bill);
  assert.throws(() => newSchedule(db,{...bill,name:' internet ',first:'2027-02-01'}));
  assert.equal(state().plans.length,1);
  assert.equal(balance(),1480000);
});

test('version 6 schedules still restore before using version 7 recurrence fields', () => {
  const {db,state,dues} = setup();
  storePlan(db,phone);
  recordPayment(db,state(),{expense:installment,origin:'dues',due:dues()[0]});
  const data = JSON.parse(packBackup({...state(),bills:[],goals:[]},expense.date));
  assert.equal(data.version,7);
  data.version = 6;
  replaceAll(db,readBackup(JSON.stringify(data))!);
  assert.equal(dues()[0].paid,expense.date);
  assert.equal(dues()[0].plan.links?.['2027-01'].origin,'dues');
  data.plans[0].previous = ['2027-01-02'];
  assert.equal(readBackup(JSON.stringify(data)),null);
});
