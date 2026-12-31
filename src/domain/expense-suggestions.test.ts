import assert from 'node:assert/strict';
import { test } from 'node:test';
import { suggestions } from './expense-suggestions.ts';
import { walletMatches } from './payments.ts';
import type { Entry } from './entry.ts';
import type { Plan } from './dues.ts';

const entry: Entry = {id:1,type:'expense',icon:'Food',label:'Lunch',date:'2026-12-01',cents:10000};
test('suggestions use the latest local label and category, excluding future and non-expense entries',() => {
  const entries:Entry[] = [entry,{...entry,id:2,label:' lunch ',cents:12000},{...entry,id:3,type:'budget'},
    {...entry,id:4,date:'2026-12-31'},{...entry,id:5,label:'Snack'}, {...entry,id:6,label:'Coffee'}, {...entry,id:7,label:'Tea',date:'2026-11-29'}];
  assert.deepEqual(suggestions(entries,[],'2026-12-23').map(s => s.entry.id),[6,5,2]);
});
test('suggested payment reviews an unpaid occurrence without copying a recurrence or changing the source',() => {
  const recent:Entry = {...entry,icon:'Installments',label:'Phone',date:'2026-11-27'};
  const plan:Plan = {id:1,kind:'Installment',name:'Phone',first:'2026-11-27',count:12,cents:10000,paid:{'2026-11':'2026-11-27'}};
  const day = '2026-12-23';
  const [s] = suggestions([recent],[plan],day);
  assert.equal(s.due,'2026-12-27');
  assert.equal(walletMatches([plan],{...recent,date:day},s.due)[0].date,s.due);
  assert.deepEqual(plan.paid,{'2026-11':'2026-11-27'});
  assert.equal(recent.date,'2026-11-27');
});
