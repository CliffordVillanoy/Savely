import { remaining, type Part, type Plan } from '../domain/dues.ts';
import type { Database } from './database.ts';

export function readPlans(db: Database): Plan[] {
  const plans: Plan[] = db.getAllSync<{id: number; details: string}>('SELECT id, details FROM dues ORDER BY id')
    .map(({ id, details }) => ({ ...JSON.parse(details), id }));
  const byId = new Map(plans.map(p => [p.id,p]));
  const rows = db.getAllSync<{plan: number; month: string; entryId: number; origin: 'wallet'|'dues'; date: string; cents: number; label: string}>(
    'SELECT plan_id AS plan, month, entry_id AS entryId, origin, date, cents, label FROM payments JOIN entries ON entries.id = entry_id');
  for (const { plan, month, date, label, ...link } of rows) {
    const p = byId.get(plan)!;
    (p.links ??= {})[month] = link;
    p.paid[month] = date;
    if (p.standalone) { p.cents = link.cents; p.name = label; }
  }
  const parts = db.getAllSync<Part & {plan:number}>(`SELECT plan_id AS plan, month, entry_id AS entryId,
    allocations.cents, origin, date FROM allocations JOIN entries ON entries.id=entry_id ORDER BY date,entry_id,month`);
  for (const {plan,...part} of parts) {
    const p = byId.get(plan)!;
    (p.parts ??= []).push(part);
    if (!remaining(p,part.month)) p.paid[part.month] = part.date;
  }
  return plans;
}

export function storePlan(db: Database, { id, links, parts, paid, ...details }: Plan) {
  const legacy = { ...paid };
  for (const key of Object.keys(links ?? {})) delete legacy[key];
  for (const part of parts ?? []) delete legacy[part.month];
  const json = JSON.stringify({ ...details, paid: legacy });
  if (id) {
    db.runSync('UPDATE dues SET details = ? WHERE id = ?', json, id);
    return id;
  }
  return db.runSync('INSERT INTO dues (details) VALUES (?)', json).lastInsertRowId;
}
