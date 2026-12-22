import { DatabaseSync } from 'node:sqlite';
import { migrate, type Database } from './database.ts';

/** Real SQLite behind the part of expo-sqlite's API that the app uses. */
export function open(file = ':memory:', version?: number) {
  const sqlite = new DatabaseSync(file);
  const db: Database = {
    execSync: (sql) => sqlite.exec(sql),
    runSync: (sql, ...params) => ({ lastInsertRowId: Number(sqlite.prepare(sql).run(...params).lastInsertRowid) }),
    getAllSync: <T>(sql: string) => sqlite.prepare(sql).all().map((row) => ({ ...row })) as T[],
  };
  migrate(db, version);
  return { db, close: () => sqlite.close() };
}
