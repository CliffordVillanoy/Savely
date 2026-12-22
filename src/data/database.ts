/** The part of expo-sqlite's SQLiteDatabase that the app uses. */
export type Database = {
  execSync(sql: string): void;
  runSync(sql: string, ...params: (string | number)[]): { lastInsertRowId: number };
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
];

/** Run on every open. `version` stops early, so a test can start from an older phone. */
export function migrate(db: Database, version = MIGRATIONS.length) {
  db.execSync('PRAGMA foreign_keys = ON'); // SQLite forgets this when the app closes
  const [{ user_version: done }] = db.getAllSync<{ user_version: number }>('PRAGMA user_version');
  MIGRATIONS.slice(done, version).forEach((sql, i) => {
    db.execSync(`BEGIN; ${sql} PRAGMA user_version = ${done + i + 1}; COMMIT;`);
  });
}
