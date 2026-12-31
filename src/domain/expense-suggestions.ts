import { newestFirst, type Entry } from './entry.ts';
import { dueAmount, type Plan } from './dues.ts';
import { walletMatches } from './payments.ts';

export function suggestions(entries: Entry[], plans: Plan[], day: string) {
  const recent = entries.filter(e => e.type === 'expense' && e.date <= day).sort(newestFirst);
  const result: {entry: Entry; due?: string}[] = [];
  const seen = new Set<string>();
  for (const entry of recent) {
    const label = entry.label.trim().toLowerCase();
    const key = entry.icon + ':' + label;
    if (seen.has(key)) continue;
    seen.add(key);
    const payment = entry.icon === 'Bills' || entry.icon === 'Installments';
    const due = payment ? walletMatches(plans,{...entry,date:day}).find(item => !item.paid &&
      item.plan.name.trim().toLowerCase() === label) : undefined;
    result.push({entry:due ? {...entry,cents:dueAmount(due)} : entry,due:due?.date});
    if (result.length === 3) break;
  }
  return result;
}

// Suggestions never change a category or post a transaction on their own.
export function recognize(entries:Entry[],plans:Plan[],label:string) {
  const name = label.trim().toLowerCase();
  if (name.length < 3) return;
  if (/\b(salary|paycheck|payroll|income|sweldo|sahod)\b/.test(name)) return {type:'budget' as const};
  if (/^(savings?|ipon)$/.test(name)) return {type:'savings' as const};
  const plan = plans.find(p => !p.standalone && !p.through && p.name.trim().toLowerCase() === name);
  if (plan) return {type:'expense' as const,icon:plan.kind === 'Bill' ? 'Bills' as const : 'Installments' as const};
  const prior = entries.filter(e => e.label.trim().toLowerCase() === name).sort(newestFirst)[0];
  if (prior) return {type:prior.type,icon:prior.icon};
  if (/\b(internet|water|electricity|broadband|rent)\b/.test(name)) return {type:'expense' as const,icon:'Bills' as const};
}
