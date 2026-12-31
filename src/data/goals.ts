import type { Goal, NewGoal, NewSaving, Saving } from '../domain/goal.ts';
import { together, type Database } from './database.ts';

export function readGoals(db: Database): Goal[] {
  const goals = db
    .getAllSync<Omit<Goal, 'savings' | 'icon'> & { icon: Goal['icon'] | null }>('SELECT id, name, price, planned, period, due, icon FROM goals ORDER BY id')
    .map(({ icon, ...goal }): Goal => ({ ...goal, ...(icon && { icon }), savings: [] }));
  const byId = new Map(goals.map((goal) => [goal.id, goal]));
  db.getAllSync<Saving & { goalId: number }>(
    'SELECT id, goal_id AS goalId, cents, date, entry_id AS entryId FROM goal_savings ORDER BY id',
  ).forEach(({ goalId, ...saving }) => byId.get(goalId)?.savings.push(saving));
  return goals;
}

export const insertGoal = (db: Database, { name, price, planned, period, due = null, icon }: NewGoal) =>
  db.runSync(
    'INSERT INTO goals (name, price, planned, period, due, icon) VALUES (?, ?, ?, ?, ?, ?)',
    name, price, planned, period, due, icon ?? null,
  ).lastInsertRowId;

/** Wallet shows the new name on the money that was moved here. */
export const updateGoal = (db: Database, { id, name, price, planned, period, due = null, icon }: NewGoal & { id: number }) =>
  together(db, () => {
    db.runSync(
      'UPDATE goals SET name = ?, price = ?, planned = ?, period = ?, due = ?, icon = ? WHERE id = ?',
      name, price, planned, period, due, icon ?? null, id,
    );
    db.runSync('UPDATE entries SET label = ? WHERE id IN (SELECT entry_id FROM goal_savings WHERE goal_id = ?)', name, id);
  });

/** Its savings go with it. Money that was moved from Extra stays in Wallet as savings. */
export const deleteGoal = (db: Database, id: number) => db.runSync('DELETE FROM goals WHERE id = ?', id);

export const insertSaving = (db: Database, goalId: number, { cents, date }: NewSaving, entryId: number | null = null) =>
  db.runSync('INSERT INTO goal_savings (goal_id, cents, date, entry_id) VALUES (?, ?, ?, ?)', goalId, cents, date, entryId)
    .lastInsertRowId;

export const updateSaving = (db: Database, { id, cents, date }: NewSaving & { id: number }) =>
  together(db, () => {
    db.runSync('UPDATE goal_savings SET cents = ?, date = ? WHERE id = ?', cents, date, id);
    db.runSync(
      'UPDATE entries SET cents = ?, date = ? WHERE id = (SELECT entry_id FROM goal_savings WHERE id = ?)',
      cents, date, id,
    );
  });

/** Money that was moved from Extra goes back: its Wallet entry goes too. */
export const deleteSaving = (db: Database, id: number) =>
  together(db, () => {
    db.runSync('DELETE FROM entries WHERE id = (SELECT entry_id FROM goal_savings WHERE id = ?)', id);
    db.runSync('DELETE FROM goal_savings WHERE id = ?', id);
  });
