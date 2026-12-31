import assert from 'node:assert/strict';
import { test } from 'node:test';
import { packBackup, readBackup } from '../domain/backup.ts';
import { duesIn } from '../domain/dues.ts';
import { forecast } from '../domain/forecast.ts';
import { firstSchedule } from '../domain/schedule.ts';
import { walletMonth } from '../domain/wallet.ts';
import { analytics, posted } from '../domain/wallet-analytics.ts';
import { linkedDue, paymentDates, walletMatches, walletNotice } from '../domain/payments.ts';
import { widgetData } from '../domain/widgets.ts';
import { writeCsv } from '../domain/csv.ts';
import { newSchedule } from './payments.ts';
import { replaceAll } from './backup.ts';
import { fillBills, insertBill, readBills } from './bills.ts';
import { readPlans } from './dues.ts';
import { insertEntry, readEntries } from './entries.ts';
import { open } from './test-database.ts';
import { pay, scheduleDue } from './undo.ts';

const now = '2027-12-31';

test('payment labels distinguish early, same-month and late payments across years', () => {
  assert.equal(paymentDates('2026-12-29','2027-01-15'),'Paid Dec 29 · Due Jan 15');
  assert.equal(paymentDates('2027-01-15','2027-01-15'),'Paid Jan 15');
  assert.equal(paymentDates('2027-01-15','2026-12-29'),'Paid Jan 15 · Due Dec 29');
  assert.equal(walletNotice('2026-12-29','2027-01-15'),'This payment will appear in your December Wallet.');
  assert.equal(walletNotice('2027-01-15','2027-01-20'),undefined);
  assert.equal(walletNotice('2027-01-15','2026-12-29'),'This payment will appear in your January Wallet.');
});

for (const early of [false,true]) test('December 29 report from both tabs, paid ' + (early ? 'early' : 'in January'), t => {
  t.mock.timers.enable({apis:['Date'],now:new Date(2026,11,29)});
  const { db } = open();
  const read = () => ({entries:readEntries(db),plans:readPlans(db)});
  const estimate = (date:string) => forecast(readEntries(db),readPlans(db),{frequency:'No fixed payday',dates:[]},date);
  const dec = '2026-12-29';
  insertEntry(db,{type:'budget',label:'Budget',date:dec,cents:1480000});
  const csv = writeCsv(readEntries(db));
  scheduleDue(db,'Installment','Phone',106000,{next:'2027-01-15',remaining:12});
  newSchedule(db,{id:0,kind:'Bill',name:'Internet',cents:50000,first:'2027-01-20',count:0,paid:{}});
  assert.equal(posted(readEntries(db),'2026-12',dec).length,0);
  assert.equal(writeCsv(readEntries(db)),csv);
  assert.equal(widgetData(readEntries(db),dec,false).extra,'₱14,800');
  assert.equal(analytics(readEntries(db),[],'expenses','2027-01','2027-01-31').total,0);
  assert.equal(estimate(dec).balance,1480000);
  assert.equal(estimate('2027-01-01').left,1324000);
  const [phone,bill] = duesIn(readPlans(db),'2027-01');
  if (!early) t.mock.timers.setTime(new Date(2027,0,20).getTime());
  for (const due of [phone,bill]) {
    const date = early ? dec : due.date;
    const row = {type:'expense',label:due.plan.name,icon:due === phone ? 'Installments' : 'Bills',date,cents:due.plan.cents} as const;
    const fromWallet = (due === phone) === early;
    const match = fromWallet ? walletMatches(readPlans(db),row,due.date)[0] : due;
    pay(db,read(),{expense:row,due:match,origin:fromWallet ? 'wallet' : 'dues'});
    const entry = readEntries(db).find(e => e.label === row.label)!;
    const link = linkedDue(readPlans(db),entry.id)!;
    assert.equal(link.plan.id,due.plan.id);
    assert.equal(link.date,due.date);
    assert.equal(link.paid,date);
    assert.equal(estimate(date).balance,due === phone ? 1374000 : 1324000);
    assert.equal(estimate('2027-01-20').unpaid,due === phone ? 50000 : 0);
  }
  assert.equal(posted(readEntries(db),'2026-12',dec).length,early ? 2 : 0);
  assert.equal(posted(readEntries(db),'2027-01','2027-01-31').length,early ? 0 : 2);
  assert.equal(estimate('2027-01-31').left,1324000);
  assert.equal(analytics(readEntries(db),[],'expenses','2027-01','2027-01-31').total,early ? 0 : 156000);
  assert.ok(duesIn(readPlans(db),'2027-02').every(d => !d.paid));
});
const first = firstSchedule('2027-12',now);
const expense = { type:'expense', label:'Phone', icon:'Installments', cents:33334, date:'2028-01-31' } as const;
function setup() {
  const { db } = open();
  insertEntry(db,{ type:'budget', label:'Income', date:now, cents:100000 });
  const read = () => ({ entries:readEntries(db), plans:readPlans(db), bills:readBills(db), goals:[] });
  const month = (key: string) => walletMonth(readEntries(db),key);
  const dues = (key: string) => duesIn(readPlans(db),key);
  const estimate = (day: string) => forecast(readEntries(db),readPlans(db),{frequency:'No fixed payday',dates:[]},day);
  return {db,read,month,dues,estimate};
}

test('scheduled installments survive rollover and restore, reserve once and post once to the cent', t => {
  t.mock.timers.enable({apis:['Date'],now:new Date(2027,11,31)});
  const {db,read,month,dues,estimate} = setup();
  const create = () => scheduleDue(db,'Installment','Phone',33334,{...first,remaining:3});
  const undo = create();
  assert.throws(create);
  undo.restore();
  assert.equal(read().plans.length,0);
  create();
  assert.equal(estimate(now).left,100000);
  assert.equal(dues('2027-12').length,0);
  assert.equal(read().bills.length,0);
  fillBills(db,'2028-01');
  replaceAll(db,readBackup(packBackup(read(),now))!);
  assert.equal(month('2028-01').extra,100000);
  assert.equal(estimate('2028-01-01').left,66666);
  assert.equal(dues('2028-02')[0].date,'2028-02-29');
  assert.equal(dues('2028-03')[0].date,'2028-03-31');
  assert.equal(dues('2028-04').length,0);
  const due = dues('2028-01')[0];
  const confirm = () => pay(db,read(),{expense,due,origin:'dues'});
  assert.throws(confirm,/payment date/);
  t.mock.timers.setTime(new Date(2028,0,31).getTime());
  const action = confirm();
  assert.throws(confirm);
  assert.equal(month('2027-12').expenses,0);
  assert.equal(month('2028-01').expenses,33334);
  assert.equal(estimate(expense.date).unpaid,0);
  assert.equal(estimate(expense.date).left,66666);
  action.restore();
  assert.equal(month('2028-01').extra,100000);
  assert.equal(estimate(expense.date).unpaid,33334);
  confirm();
  replaceAll(db,readBackup(packBackup(read(),expense.date))!);
  assert.equal(estimate('2028-02-01').left,33332);
  assert.equal(estimate('2028-03-01').left,-2);
  assert.equal(estimate('2028-03-01').daily,0);
  assert.equal(month('2028-03').extra,66666);
});

test('early and late bill payments follow Paid on, with no second charge in the due month', t => {
  t.mock.timers.enable({apis:['Date'],now:new Date(2027,11,31)});
  const {db,read,month,dues,estimate} = setup();
  scheduleDue(db,'Bill','Water',12345,{...first,remaining:0});
  const water = {...expense,icon:'Bills',label:'Water',cents:12345,date:now} as const;
  pay(db,read(),{expense:water,due:dues('2028-01')[0],origin:'wallet'});
  assert.equal(month('2027-12').extra,87655);
  assert.equal(month('2028-01').expenses,0);
  assert.equal(estimate('2028-01-31').left,87655);
  t.mock.timers.setTime(new Date(2028,2,2).getTime());
  const date = '2028-03-02';
  assert.equal(estimate(date).left,62965);
  pay(db,read(),{expense:{...water,date},due:dues('2028-02')[0],origin:'dues'});
  assert.equal(month('2028-02').expenses,0);
  assert.equal(month('2028-03').expenses,12345);
  assert.equal(estimate(date).left,62965);
});

test('one-time bill matches a posted expense without a second deduction, even after undo', t => {
  t.mock.timers.enable({apis:['Date'],now:new Date(2027,11,31)});
  const {db,read,month,dues} = setup();
  scheduleDue(db,'Bill','Water',25,firstSchedule('2028-02',now,'2028-01-12'));
  assert.equal(dues('2028-02').length,0);
  insertEntry(db,{...expense,icon:'Bills',label:'Water',date:now,cents:25});
  const existing = read().entries.find(e => e.type === 'expense')!;
  const action = pay(db,read(),{expense:existing,existing,due:dues('2028-01')[0],origin:'wallet'});
  assert.equal(month('2027-12').extra,99975);
  action.restore();
  assert.equal(month('2027-12').extra,99975);
  assert.equal(dues('2028-01')[0].paid,undefined);
});

test('a cross-month payday reserves only dues before payday, then payment replaces the reserve', t => {
  t.mock.timers.enable({apis:['Date'],now:new Date(2027,11,31)});
  const {db,read,month,dues} = setup();
  const preview = (day: string) => forecast(readEntries(db),readPlans(db),{frequency:'Monthly',dates:['2027-12-15']},day);
  scheduleDue(db,'Bill','Rent',100001,{next:'2028-01-14',remaining:1});
  scheduleDue(db,'Bill','Water',1234,{next:'2028-01-15',remaining:1});
  assert.equal(preview(now).balance,100000);
  assert.equal(preview(now).unpaid,100001);
  assert.equal(preview(now).left,-1);
  assert.equal(month('2027-12').expenses,0);
  t.mock.timers.setTime(new Date(2028,0,14).getTime());
  const date = '2028-01-14';
  const rent = {...expense,icon:'Bills',label:'Rent',cents:100001,date} as const;
  pay(db,read(),{expense:rent,due:dues('2028-01')[0],origin:'dues'});
  assert.equal(month('2028-01').overspent,-1);
  assert.equal(preview(date).unpaid,0);
  assert.equal(preview(date).left,-1);
  assert.equal(preview(date).daily,0);
});

test('invalid or conflicting schedules cannot change balances or create unpaid items', t => {
  t.mock.timers.enable({apis:['Date'],now:new Date(2027,11,31)});
  const {db,read,month} = setup();
  assert.equal(firstSchedule('2028-02',now).next,'2028-02-29');
  for (const patch of [{next:'2027-12-30'},{next:'2028-02-30'},{remaining:0},{remaining:61},{preferredDay:10}]) {
    assert.throws(() => scheduleDue(db,'Installment','Phone',33334,{...first,...patch}));
  }
  for (const cents of [0,-1,12.5,NaN]) assert.throws(() => scheduleDue(db,'Bill','Water',cents,first));
  insertBill(db,{label:'Water',cents:25,day:31,filled:'2027-12'});
  assert.throws(() => scheduleDue(db,'Bill','water',25,first));
  assert.equal(read().plans.length,0);
  assert.equal(month('2027-12').extra,100000);
});
