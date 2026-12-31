import { MAX_GOALS } from '../domain/goal.ts';

/** The part of expo-sqlite's SQLiteDatabase that the app uses. */
export type Database = {
  execSync(sql: string): void;
  runSync(sql: string, ...params: (string | number | null)[]): { lastInsertRowId: number };
  getAllSync<T>(sql: string): T[];
};

// Each step runs once per phone. Never change a released step: add a new one.
const MIGRATIONS = [
  `CREATE TABLE entries (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    type TEXT NOT NULL CHECK (type IN ('expense', 'savings', 'budget')),
    cents INTEGER NOT NULL CHECK (typeof(cents) = 'integer' AND cents > 0),
    label TEXT NOT NULL,
    date TEXT NOT NULL
  );`,
  `CREATE TABLE goals (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    price INTEGER NOT NULL CHECK (typeof(price) = 'integer' AND price > 0),
    planned INTEGER NOT NULL CHECK (typeof(planned) = 'integer' AND planned > 0),
    period TEXT NOT NULL CHECK (period IN ('day', 'week', 'month'))
  );
  CREATE TABLE goal_savings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    goal_id INTEGER NOT NULL REFERENCES goals (id) ON DELETE CASCADE,
    cents INTEGER NOT NULL CHECK (typeof(cents) = 'integer' AND cents > 0),
    date TEXT NOT NULL
  );`,
  `CREATE TABLE settings (name TEXT PRIMARY KEY, value TEXT NOT NULL);`,
  // Deleting a bill stops it and keeps its entries. Deleting an entry also takes its money out of the goal.
  `CREATE TABLE bills (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    label TEXT NOT NULL,
    cents INTEGER NOT NULL CHECK (typeof(cents) = 'integer' AND cents > 0),
    day INTEGER NOT NULL CHECK (day BETWEEN 1 AND 31),
    filled TEXT NOT NULL
  );
  ALTER TABLE entries ADD COLUMN bill_id INTEGER REFERENCES bills (id) ON DELETE SET NULL;
  ALTER TABLE goal_savings ADD COLUMN entry_id INTEGER REFERENCES entries (id) ON DELETE CASCADE;`,
  `ALTER TABLE goals ADD COLUMN due TEXT;`,
  `ALTER TABLE entries ADD COLUMN icon TEXT;
  ALTER TABLE bills ADD COLUMN icon TEXT;`,
  `ALTER TABLE goals ADD COLUMN icon TEXT;
  CREATE TRIGGER goal_limit BEFORE INSERT ON goals
  WHEN (SELECT count(*) FROM goals) >= ${MAX_GOALS}
  BEGIN SELECT RAISE(ABORT, 'Goal limit reached'); END;`,
  `CREATE TABLE dues (id INTEGER PRIMARY KEY AUTOINCREMENT, details TEXT NOT NULL);`,
  `CREATE TABLE payments (
    plan_id INTEGER NOT NULL REFERENCES dues(id) ON DELETE CASCADE,
    month TEXT NOT NULL,
    entry_id INTEGER NOT NULL UNIQUE REFERENCES entries(id) ON DELETE RESTRICT,
    origin TEXT NOT NULL CHECK(origin IN ('wallet','dues')),
    PRIMARY KEY(plan_id, month)
  );`,
  `CREATE TABLE allocations (
    plan_id INTEGER NOT NULL REFERENCES dues(id) ON DELETE RESTRICT,
    month TEXT NOT NULL,
    entry_id INTEGER NOT NULL REFERENCES entries(id) ON DELETE RESTRICT,
    cents INTEGER NOT NULL CHECK(typeof(cents) = 'integer' AND cents > 0),
    origin TEXT NOT NULL CHECK(origin IN ('wallet','dues')),
    PRIMARY KEY(plan_id,month,entry_id)
  );
  CREATE INDEX allocated_entry ON allocations(entry_id);`,
];

/** Stores all of `change`, or nothing when a part of it fails. */
export function together<T>(db: Database, change: () => T): T {
  db.execSync('BEGIN');
  try {
    const result = change();
    db.execSync('COMMIT');
    return result;
  } catch (error) {
    db.execSync('ROLLBACK');
    throw error;
  }
}

/** Run on every open. `version` stops early, so a test can start from an older phone. */
export function migrate(db: Database, version = MIGRATIONS.length) {
  db.execSync('PRAGMA foreign_keys = ON'); // SQLite forgets this when the app closes
  const [{ user_version: done }] = db.getAllSync<{ user_version: number }>('PRAGMA user_version');
  MIGRATIONS.slice(done, version).forEach((sql, i) => {
    db.execSync(`BEGIN; ${sql} PRAGMA user_version = ${done + i + 1}; COMMIT;`);
  });
}
