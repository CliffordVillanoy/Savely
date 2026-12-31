import assert from 'node:assert/strict';
import { test } from 'node:test';
import { insertEntry,readEntries } from '../data/entries.ts';
import { readPlans,storePlan } from '../data/dues.ts';
import { open } from '../data/test-database.ts';
import { pay } from '../data/undo.ts';
import { duesIn } from './dues.ts';
import type { Entry } from './entry.ts';
import type { Goal } from './goal.ts';
import { walletMonth } from './wallet.ts';
import { analytics, posted } from './wallet-analytics.ts';

const today = '2026-12-23';
const month = '2026-12';
function row(id:number,date:string,cents:number,icon:Entry['icon']='Bills'): Entry {
  return {id,date,cents,icon,type:'expense',label:'Sample'};
}
const entries = [row(1,'2026-12-04',40000),row(2,'2026-12-10',80000),
  row(3,'2026-12-21',30000,'Transportation'),row(4,today,10000,'Food'),
  row(5,'2026-11-23',200000),row(6,'2026-11-24',30000),row(7,'2026-12-24',22200)];
test('posted totals agree with bars, groups, list, previous dates and the selected interval',()=>{
  const report = analytics(entries,[],'expenses',month,today);
  assert.equal(report.total,160000);
  assert.equal(walletMonth(posted(entries,month,today),month).expenses,report.total);
  assert.deepEqual(report.comparison,{change:-20,range:'Nov 1–23'});
  assert.equal(report.breakdown[0].percent,75);
  assert.deepEqual(report.breakdown[0].entries.map(e=>e.id),[2,1]);
  assert.deepEqual(report.intervals.map(i=>i.label),['1–7','8–14','15–21','22–23']);
  assert.equal(report.intervals.reduce((n,i)=>n+i.cents,0),report.total);
  const week = analytics(entries,[],'expenses',month,today,'This month',1);
  assert.equal(week.total,report.total);
  assert.equal(week.subtotal,80000);
  assert.equal(week.breakdown[0].percent,100);
  assert.equal(week.intervalLabel,'Dec 8–14');
  assert.equal(analytics(entries,[],'expenses',month,today,'Last month').total,230000);
});

test('goal links count once, even for equal goal names and additional independent savings',()=>{
  const goals:Goal[] = [1,2].map(id=>({id,name:'Emergency fund',planned:1,period:'month',price:90000,
    savings:[{id:1,entryId:id,cents:30000,date:today},{id:2,cents:99999,date:today}]}));
  const rows = [20000,30000,40000,10000].map((n,i):Entry=>({...row(i+1,today,n),type:'savings',goalId:[1,2,1,null][i]}));
  const report = analytics(rows,goals,'savings',month,today);
  assert.equal(report.total,100000);
  assert.deepEqual(report.breakdown.map(g=>[g.id,g.percent]),[['1',60],['2',30],['other',10]]);
  assert.equal(report.breakdown[2].name,'Other savings');
  assert.equal(report.comparison,undefined);
});

test('empty, missing baseline, shorter month, leap day, year rollover and quarters',()=>{
  const empty = analytics([],[],'expenses',month,today);
  assert.equal(empty.total,0);
  assert.equal(empty.breakdown.length,0);
  assert.equal(empty.comparison,undefined);
  const history = [row(1,'2024-02-29',120),row(2,'2024-03-29',90),row(3,'2024-03-31',50),
    row(4,'2024-04-01',20),row(5,'2024-07-01',40),row(6,'2024-12-31',70),row(7,'2025-01-01',10)];
  const march = analytics(history,[],'expenses','2024-03','2024-03-31');
  assert.equal(march.total,140);
  assert.equal(march.comparison?.change,-25);
  assert.equal(march.intervals[4].label,'29–31');
  assert.equal(analytics(history,[],'expenses','2024-07',today).comparison,undefined);
  assert.equal(analytics(history,[],'expenses','2024-02',today).intervals[4].label,'29');
  assert.equal(analytics(history,[],'expenses','2025-01',today,'Last month').total,70);
  const year = analytics(history,[],'expenses','2024-11',today,'This year',2);
  assert.deepEqual(year.intervals.map(i=>i.cents),[260,20,40,70]);
  assert.equal(year.subtotal,40);
  assert.equal(year.rows.length,6);
});

test('new payments and matched expenses stay counted once across Undo',()=>{
  for(const match of [true,false]){
    const {db,close} = open();
    const expense = row(1,today,169900);
    if(match) insertEntry(db,expense);
    storePlan(db,{id:0,name:'Sample',kind:'Bill',first:today,count:0,cents:expense.cents,paid:{}});
    const plans = readPlans(db);
    const rows = readEntries(db);
    const total = () => analytics(readEntries(db),[],'expenses',month,today).total;
    const before = total();
    const undo = pay(db,{entries:rows,plans},{expense,due:duesIn(plans,month)[0],existing:rows[0],origin:match?'wallet':'dues'});
    assert.equal(total(),169900);
    undo.restore();
    assert.equal(total(),before);
    close();
  }
});
