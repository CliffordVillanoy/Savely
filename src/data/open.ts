import { openDatabaseSync } from 'expo-sqlite';
import { migrate } from './database';

export const db = openDatabaseSync('savely.db');
migrate(db);
