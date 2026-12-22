import type { Goal, NewGoal, NewSaving, Saving } from '../domain/goal.ts';
import type { Database } from './database.ts';

export function readGoals(db: Database): Goal[] {
  const goals = db
    .getAllSync<Omit<Goal, 'savings'>>('SELECT id, name, price, planned, period FROM goals ORDER BY id')
    .map((goal): Goal => ({ ...goal, savings: [] }));
  const byId = new Map(goals.map((goal) => [goal.id, goal]));
  db.getAllSync<Saving & { goalId: number }>(
    'SELECT id, goal_id AS goalId, cents, date FROM goal_savings ORDER BY id',
  ).forEach(({ goalId, ...saving }) => byId.get(goalId)?.savings.push(saving));
  return goals;
}

export const insertGoal = (db: Database, { name, price, planned, period }: NewGoal) =>
  db.runSync('INSERT INTO goals (name, price, planned, period) VALUES (?, ?, ?, ?)', name, price, planned, period)
    .lastInsertRowId;

export const updateGoal = (db: Database, { id, name, price, planned, period }: NewGoal & { id: number }) =>
  db.runSync(
    'UPDATE goals SET name = ?, price = ?, planned = ?, period = ? WHERE id = ?',
    name, price, planned, period, id,
  );

/** Its savings go with it. */
export const deleteGoal = (db: Database, id: number) => db.runSync('DELETE FROM goals WHERE id = ?', id);

export const insertSaving = (db: Database, goalId: number, { cents, date }: NewSaving) =>
  db.runSync('INSERT INTO goal_savings (goal_id, cents, date) VALUES (?, ?, ?)', goalId, cents, date).lastInsertRowId;

export const updateSaving = (db: Database, { id, cents, date }: Saving) =>
  db.runSync('UPDATE goal_savings SET cents = ?, date = ? WHERE id = ?', cents, date, id);

export const deleteSaving = (db: Database, id: number) => db.runSync('DELETE FROM goal_savings WHERE id = ?', id);
