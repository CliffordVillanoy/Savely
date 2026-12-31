import { test } from 'node:test';
import assert from 'node:assert/strict';
import { open } from './test-database.ts';
import { migrate } from './database.ts';
import { insertEntry, readEntries, updateEntry } from './entries.ts';
import { storePlan, readPlans } from './dues.ts';
import { allocate, pay, recurringExpense } from './undo.ts';
import { insertBill, readBills, scheduleLegacyBills } from './bills.ts';
import { replaceAll } from './backup.ts';
import { readBackup, packBackup } from '../domain/backup.ts';
import { distribute, openDates, partDates } from '../domain/allocation.ts';
import { dueAmount, duesIn, message, remaining, type Plan } from '../domain/dues.ts';
import { forecast } from '../domain/forecast.ts';
import { balances, savingsEstimate } from '../domain/planning.ts';
import { recognize } from '../domain/expense-suggestions.ts';
import { expenseChoices, walletMatches } from '../domain/payments.ts';
import { walletMonth } from '../domain/wallet.ts';

const date = '2026-02-05';
const jan = '2026-01', feb = '2026-02';
const plan:Plan = {id:0,name:'Phone',cents:100000,kind:'Installment',first:jan+'-31',count:12,paid:{}};
const phone = {label:'Phone',date,type:'expense',icon:'Installments',cents:200000} as const;
const period = {frequency:'No fixed payday',dates:[]} as const;
function setup(p=plan) {
  const {db}=open();
  const id=storePlan(db,p);
  insertEntry(db,{type:'budget',label:'Salary',cents:1000000,date:'2026-01-01'});
  const read=()=>({plans:readPlans(db),entries:readEntries(db)});
  const info=()=>forecast(readEntries(db),readPlans(db),{frequency:period.frequency,dates:[]},date);
  const totals=()=>{const {balance,unpaid,left}=info();return [balance,unpaid,left];};
  const post=(cents:number,dates?:string[])=>{
    const state=read();
    const target=state.plans[0];
    const {slices}=distribute(target,dates ?? openDates(target,date),cents);
    return allocate(db,state,id,{date,cents,slices});
  };
  return {db,id,read,totals,post};
}

test('Build 29 upgrade preserves expense IDs and paid links, repeated migration is safe',()=>{
  const {db}=open(':memory:',9);
  const id=storePlan(db,plan);
  const e=insertEntry(db,{...phone,cents:100000});
  db.runSync('INSERT INTO payments VALUES(?,?,?,?)',id,jan,e,'dues');
  migrate(db);migrate(db);
  assert.equal(readPlans(db)[0].links?.[jan].entryId,e);
  assert.equal(readEntries(db).length,1);
  assert.equal(remaining(readPlans(db)[0],jan),0);
});

test('one February charge covers January and February, no duplicate after restart or retry',()=>{
  const {db,id,read,totals,post}=setup();
  const before=read();
  const dates=openDates(before.plans[0],date);
  assert.deepEqual(dates.slice(0,3),['2026-01-31','2026-02-28','2026-03-31']);
  assert.equal(walletMatches(before.plans,phone)[0].date,dates[0]);
  assert.deepEqual(totals(),[1000000,200000,800000]);
  const action=post(200000);
  const {entries,plans}=read();
  assert.equal(entries.length,2);
  assert.deepEqual(partDates(plans[0],entries[1].id),dates.slice(0,2));
  assert.deepEqual(plans[0].paid,{[jan]:date,[feb]:date});
  assert.deepEqual(totals(),[800000,0,800000]);
  assert.equal(walletMonth(entries,jan).expenses,0);
  assert.equal(walletMonth(entries,feb).expenses,200000);
  assert.equal(expenseChoices(plans,entries,duesIn(plans,'2026-03')[0],date).available.length,0);
  assert.throws(()=>allocate(db,before,id,{date,cents:100000,slices:[{month:jan,cents:100000}]}));
  assert.throws(()=>post(100000,[dates[0]]));
  assert.throws(()=>updateEntry(db,{...entries[1],cents:1}));
  action.restore();
  assert.deepEqual(read(),before);
});

test('partial bill reserves only the remainder down to one centavo and reminder reflects it',()=>{
  const {db,read,post,totals}=setup({...plan,kind:'Bill',count:1});
  post(40001);
  assert.deepEqual(totals(),[959999,59999,900000]);
  const [due]=duesIn(readPlans(db),jan);
  assert.equal(dueAmount(due),59999);
  assert.match(message([due],0,false).body,/599\.99/);
  assert.throws(()=>pay(db,read(),{due,expense:{...phone,icon:'Bills',cents:100000},origin:'dues'}));
  post(59998);
  assert.equal(remaining(readPlans(db)[0],jan),1);
  const finish=post(1);
  assert.deepEqual(totals(),[900000,0,900000]);
  finish.restore();
  assert.equal(remaining(readPlans(db)[0],jan),1);
});

test('allocation edits, removal and undo update every affected payment atomically',()=>{
  const {db,id,read,post,totals}=setup();
  post(150000);
  const original=read();
  const editId=original.entries[1].id;
  const edit=allocate(db,original,id,{editId,cents:30000,date:'2026-01-22',slices:[{month:feb,cents:30000}]});
  assert.equal(walletMonth(readEntries(db),jan).expenses,30000);
  assert.deepEqual(totals(),[970000,170000,800000]);
  edit.restore();
  assert.deepEqual(read(),original);
  const undo=allocate(db,read(),id,{editId,cents:150000,date,slices:[]});
  assert.deepEqual(totals(),[1000000,200000,800000]);
  undo.restore();
  assert.deepEqual(read(),original);
});

test('manual month selection, advance payment and excess validation',()=>{
  const {db,id,read,post,totals}=setup();
  post(100000,['2026-02-28']);
  assert.equal(remaining(readPlans(db)[0],jan),100000);
  post(150000);
  assert.deepEqual(totals(),[750000,0,750000]);
  assert.equal(remaining(readPlans(db)[0],'2026-03'),50000);
  const before=read();
  for (const slices of [[{month:jan,cents:2}],[{month:'2027-01',cents:2}],[{month:'2026-03',cents:1}],
    [{month:'2026-03',cents:1},{month:'2026-03',cents:1}]]) {
    assert.throws(()=>allocate(db,read(),id,{date,cents:2,slices}));
  }
  assert.throws(()=>post(2000000));
  assert.deepEqual(read(),before);
});

test('one existing expense can be allocated, unlinked and restored without changing Wallet',()=>{
  const {db,id,read,totals}=setup();
  const existingId=insertEntry(db,phone);
  const slices=[{month:jan,cents:100000},{month:feb,cents:100000}];
  allocate(db,read(),id,{existingId,date,cents:200000,slices});
  assert.deepEqual(totals(),[800000,0,800000]);
  assert.throws(()=>allocate(db,read(),id,{existingId,date,cents:200000,slices}));
  allocate(db,read(),id,{editId:existingId,date,cents:200000,slices:[]});
  assert.deepEqual(totals(),[800000,200000,600000]);
  assert.equal(readEntries(db).length,2);
});

test('backup remaps combined and partial payments and rejects tampered sums or completion dates',()=>{
  const {db,read,post,totals}=setup();
  post(120001);post(453);
  const file=packBackup({...read(),bills:[],goals:[]},date);
  const before=totals();
  const backup=readBackup(file)!;
  assert.ok(backup);
  replaceAll(db,backup);
  assert.deepEqual(totals(),before);
  assert.equal(remaining(readPlans(db)[0],feb),79546);
  assert.equal(readEntries(db).length,3);
  for(const key of ['cents','month','entryId','date']) {
    const data=JSON.parse(file);data.plans[0].parts[0][key]=-1;
    assert.equal(readBackup(JSON.stringify(data)),null);
  }
  const data=JSON.parse(file);data.plans[0].paid[feb]=date;
  assert.equal(readBackup(JSON.stringify(data)),null);
});

test('savings gap never silently modifies savings, forecasts exclude paid bills from everyday costs',()=>{
  const {db,read,post}=setup();
  const rows=read().entries;
  const after=balances([...rows,{...phone,cents:300000},{...phone,type:'savings',cents:800000}],[],undefined,date);
  assert.deepEqual([after.available,after.gap],[0,100000]);
  assert.equal(savingsEstimate(rows,[],undefined,date,0),undefined);
  post(200000);
  for(const d of [10,12,22]) insertEntry(db,{...phone,icon:'Food',label:'Lunch',date:'2026-01-'+d,cents:10000});
  const {entries,plans}=read();
  const estimate=savingsEstimate(entries,plans,undefined,date,100000)!;
  assert.equal(estimate.living,24000);
  assert.equal(estimate.suggested,646000);
  assert.equal(recognize(entries,plans,'Salary')?.type,'budget');
  assert.equal(recognize(entries,plans,'Phone')?.icon,'Installments');
  assert.equal(recognize(entries,plans,'savings')?.type,'savings');
});

test('editing an existing full payment to a partial payment reopens the difference, undo restores the original link',()=>{
  const {db,id,read,totals}=setup();
  const due=duesIn(readPlans(db),jan)[0];
  pay(db,read(),{origin:'dues',due,expense:{...phone,cents:100000}});
  const before=read();
  const edit=allocate(db,before,id,{date,cents:40000,editId:before.entries[1].id,slices:[{month:jan,cents:40000}]});
  assert.deepEqual(totals(),[960000,160000,800000]);
  assert.equal(remaining(readPlans(db)[0],jan),60000);
  edit.restore();
  assert.deepEqual(read(),before);
});

test('legacy rules and monthly expense setup never auto-post a future expense',()=>{
  const {db}=open();
  const billId=insertBill(db,{label:'Water',cents:40000,day:31,filled:jan});
  const entryId=insertEntry(db,{...phone,label:'Water',date:jan+'-31',cents:40000},billId);
  scheduleLegacyBills(db);
  scheduleLegacyBills(db);
  assert.equal(readBills(db).length,0);
  assert.equal(readEntries(db).length,1);
  assert.equal(readEntries(db)[0].id,entryId);
  assert.equal(readPlans(db).length,1);
  assert.equal(duesIn(readPlans(db),feb)[0].date,'2026-02-28');
  assert.equal(duesIn(readPlans(db),'2026-03')[0].date,'2026-03-31');
  const undo=recurringExpense(db,{...phone,icon:'Food',label:'Lunch'});
  assert.equal(readEntries(db).length,2);
  assert.equal(readPlans(db).length,2);
  undo.restore();
  assert.equal(readEntries(db).length,1);
  assert.equal(readPlans(db).length,1);
});

test('failure on the second allocation leaves no expense or dangling first share',()=>{
  const {db,read,post}=setup();
  const before=read();
  db.execSync("CREATE TRIGGER fail_second BEFORE INSERT ON allocations WHEN NEW.month='2026-02' BEGIN SELECT RAISE(ABORT,'full'); END;");
  assert.throws(()=>post(200000));
  assert.deepEqual(read(),before);
});

test('each centavo of an arbitrary payment is either allocated once or reported as excess',()=>{
  const dates=openDates(plan,date);
  for(let n=1;n<=1300000;n+=997) {
    const {slices,left}=distribute(plan,dates,n);
    assert.equal(slices.reduce((sum,s)=>sum+s.cents,0)+left,n);
    assert.equal(left,Math.max(0,n-1200000));
    assert.equal(slices.length,new Set(slices.map(p=>p.month)).size);
    assert.ok(slices.every(s=>s.cents>0 && s.cents<=100000));
  }
});
