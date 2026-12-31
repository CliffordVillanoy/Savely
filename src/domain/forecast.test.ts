import { test } from 'node:test';
import assert from 'node:assert/strict';
import { open } from '../data/test-database.ts';
import { readEntries, insertEntry } from '../data/entries.ts';
import { readPlans, storePlan } from '../data/dues.ts';
import { pay } from '../data/undo.ts';
import { forecast, outstanding } from './forecast.ts';
import type { Plan } from './dues.ts';
import type { Payday } from './payday.ts';

const now = '2026-12-23';
const payday: Payday = {frequency:'Monthly',dates:['2026-12-30']};
const bill: Plan = {id:0, name:'Internet',kind:'Bill',first:'2026-12-24',count:0,cents:169900,paid:{}};

test('scheduled dues stay reserved exactly once before payment, after posting, and after undo',() => {
  const {db} = open();
  insertEntry(db,{type:'budget',label:'Budget',date:now,cents:1480000});
  insertEntry(db,{type:'budget',label:'Later',date:'2026-12-30',cents:200000});
  storePlan(db,bill);
  storePlan(db,{...bill,kind:'Installment',name:'Phone',count:6,first:'2026-12-27',cents:250000});
  const read = () => ({entries:readEntries(db),plans:readPlans(db)});
  const estimate = (p=payday) => forecast(read().entries,read().plans,p,now);
  const before = estimate();
  assert.deepEqual([before.days,before.balance,before.unpaid,before.left,before.daily],[7,1480000,419900,1060100,151442]);
  const flex = estimate({frequency:'No fixed payday',dates:[]});
  assert.deepEqual([flex.days,flex.daily],[9,117788]);
  const action = pay(db,read(),{expense:{type:'expense',label:'Internet',icon:'Bills',cents:169900,date:now},due:before.items[0],origin:'dues'});
  const after = estimate();
  assert.deepEqual([after.balance,after.unpaid,after.left,after.daily],[1310100,250000,1060100,151442]);
  action.restore();
  assert.deepEqual(estimate(),before);
});
test('arrears, cutoff, payday, shortfall and zero dues',() => {
  const plan = {...bill,previous:['2026-09-21'],first:'2026-10-31',paid:{'2026-11':now}};
  const items = outstanding([plan,{...bill,first:'2026-12-30'}],'2026-12-29');
  assert.deepEqual(items.map(d=>d.date),['2026-09-21','2026-10-31']);
  assert.equal(forecast([],[],payday,now).unpaid,0);
  const result = forecast([],[bill],payday,now);
  assert.equal(result.left,-169900);
  assert.equal(result.daily,0);
  assert.equal(forecast([],[bill],payday,'2026-12-30').days,0);
  assert.equal(outstanding([{...bill,first:'2100-12-03'}],'2101-01-03').length,1);
});
