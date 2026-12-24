import type { Goal, NewGoal, NewSaving, Saving } from '../domain/goal.ts';
import { together, type Database } from './database.ts';
import { insertEntry } from './entries.ts';

export function readGoals(db: Database): Goal[] {
  const goals = db
    .getAllSync<Omit<Goal, 'savings'>>('SELECT id, name, price, planned, period, due FROM goals ORDER BY id')
    .map((goal): Goal => ({ ...goal, savings: [] }));
  const byId = new Map(goals.map((goal) => [goal.id, goal]));
  db.getAllSync<Saving & { goalId: number }>(
    'SELECT id, goal_id AS goalId, cents, date, entry_id AS entryId FROM goal_savings ORDER BY id',
  ).forEach(({ goalId, ...saving }) => byId.get(goalId)?.savings.push(saving));
  return goals;
}

export const insertGoal = (db: Database, { name, price, planned, period, due = null }: NewGoal) =>
  db.runSync(
    'INSERT INTO goals (name, price, planned, period, due) VALUES (?, ?, ?, ?, ?)',
    name, price, planned, period, due,
  ).lastInsertRowId;

/** Wallet shows the new name on the money that was moved here. */
export const updateGoal = (db: Database, { id, name, price, planned, period, due = null }: NewGoal & { id: number }) =>
  together(db, () => {
    db.runSync(
      'UPDATE goals SET name = ?, price = ?, planned = ?, period = ?, due = ? WHERE id = ?',
      name, price, planned, period, due, id,
    );
    db.runSync('UPDATE entries SET label = ? WHERE id IN (SELECT entry_id FROM goal_savings WHERE goal_id = ?)', name, id);
  });

/** Its savings go with it. Money that was moved from Extra stays in Wallet as savings. */
export const deleteGoal = (db: Database, id: number) => db.runSync('DELETE FROM goals WHERE id = ?', id);

export const insertSaving = (db: Database, goalId: number, { cents, date }: NewSaving, entryId: number | null = null) =>
  db.runSync('INSERT INTO goal_savings (goal_id, cents, date, entry_id) VALUES (?, ?, ?, ?)', goalId, cents, date, entryId)
    .lastInsertRowId;

/** Saves Extra for a goal: once in the goal and once in Wallet, linked to each other. */
export const moveExtra = (db: Database, { id, name }: { id: number; name: string }, { cents, date }: NewSaving) =>
  together(db, () => insertSaving(db, id, { cents, date }, insertEntry(db, { type: 'savings', cents, label: name, date })));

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
