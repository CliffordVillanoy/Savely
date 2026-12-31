import { test } from 'node:test';
import assert from 'node:assert/strict';
import { duesIn, dueReminders, type Plan } from '../domain/dues.ts';
import { open } from './test-database.ts';
import { readPlans, storePlan } from './dues.ts';
import { insertBill, readBills } from './bills.ts';
import { insertEntry, readEntries, updateEntry } from './entries.ts';
import { readSettings } from './settings.ts';
import { added, pay, removeExpense, setPayday } from './undo.ts';

const expense = { type:'expense', label:'Internet', icon:'Bills', cents:169900, date:'2026-12-23' } as const;
const plan: Plan = { id:0, name:'Internet', kind:'Bill', first:'2026-12-24', cents:169900, count:0, alerts:[1,0], paid:{} };
function setup() {
  const { db } = open();
  storePlan(db,plan);
  const read = () => ({ entries:readEntries(db), plans:readPlans(db), bills:readBills(db) });
  return { db,read,due:duesIn(read().plans,'2026-12')[0] };
}

test('payday undo restores skipped setup and an edited schedule',() => {
  const {db} = setup();
  setPayday(db,'"skip"','');
  const saved = setPayday(db,'{"frequency":"Weekly","dates":["2026-12-23"]}','');
  const previous = readSettings(db).payday;
  setPayday(db,'{}','').restore();
  assert.equal(readSettings(db).payday,previous);
  assert.throws(saved.restore);
  setPayday(db,'"skip"','');
  setPayday(db,previous!,'').restore();
  assert.equal(readSettings(db).payday,'"skip"');
});

test('payment undo restores future reminders, checks repeat taps and keeps prior expenses',() => {
  for (const source of ['new','wallet','standalone','automatic']) {
    const {db,read,due} = setup();
    if (source === 'standalone') pay(db,read(),{expense,origin:'wallet'});
    if (source === 'wallet') insertEntry(db,expense);
    if (source === 'automatic') insertEntry(db,expense,insertBill(db,{...expense,day:23,filled:'2026-12'}));
    const before = read();
    const payment = { expense, existing:before.entries[0], origin:source === 'new' ? 'dues' as const : 'wallet' as const, due };
    const undo = pay(db,before,payment);
    assert.equal(read().entries.length,1);
    assert.throws(() => pay(db,before,payment));
    undo.restore();
    assert.deepEqual(read(),before);
    assert.throws(undo.restore);
    assert.ok(dueReminders(read().plans,[],false,new Date(2026,11,23,9)).some(n => n.data.due === due.date));
  }
});

test('deleting one expense can restore its id and standalone payment, intervening edits block undo',() => {
  const {db,read} = setup();
  const id = insertEntry(db,expense);
  added(db,id,'Internet').restore();
  assert.equal(read().entries.length,0);
  pay(db,read(),{expense,origin:'wallet'});
  const before = read();
  removeExpense(db,before,before.entries[0]).restore();
  assert.deepEqual(read(),before);
  const undo = pay(db,read(),{expense,origin:'wallet'});
  updateEntry(db,{...before.entries[0],cents:100});
  assert.throws(undo.restore);
  assert.equal(read().entries.length,2);
});

test('a failure after removing the payment link rolls back the entire undo',() => {
  const {db,read,due} = setup();
  db.execSync("CREATE TRIGGER stop_delete BEFORE DELETE ON entries BEGIN SELECT RAISE(ABORT,'full'); END;");
  const action = pay(db,read(),{expense,due,origin:'dues'});
  const paid = read();
  assert.throws(action.restore,/full/);
  assert.deepEqual(read(),paid);
});

test('undo converting a one-time bill and restore its original reminder preferences',t => {
  t.mock.timers.enable({apis:['Date'],now:new Date(2026,11,23)});
  const {db,read} = setup();
  storePlan(db,{...plan,name:'Phone',count:1,alerts:[3]});
  const before = read();
  const due = duesIn(before.plans,'2026-12')[1];
  const action = pay(db,before,{expense:{...expense,label:'Phone'},due,origin:'wallet',
    schedule:{next:'2027-01-24',remaining:6,alerts:[1]}});
  assert.deepEqual(read().plans[1].alerts,[1]);
  action.restore();
  assert.deepEqual(read(),before);
});

test('undo the final installment reopens it without changing earlier paid dates',() => {
  const {db,read} = setup();
  storePlan(db,{...plan,kind:'Installment',name:'Phone',first:'2026-11-24',count:2,paid:{'2026-11':'2026-11-23'}});
  const before = read();
  const due = duesIn(before.plans,'2026-12')[1];
  const action = pay(db,before,{expense:{...expense,icon:'Installments',label:'Phone'},due,origin:'dues'});
  assert.equal(read().plans[1].paid['2026-12'],expense.date);
  action.restore();
  assert.deepEqual(read(),before);
});
