import { createPost, database } from './db';
import { firstNote, plannedTopics } from '../data/seed';

const files = import.meta.glob<string>('../../migrations/*.sql', { query: '?raw', import: 'default', eager: true });
const migrations = Object.entries(files)
  .map(([path, sql]) => ({ name: path.split('/').pop()!, sql }))
  .sort((a, b) => a.name.localeCompare(b.name));

/** Same table and names as `cf d1 migrations apply`, so both ways can be mixed. */
const LOG = `CREATE TABLE IF NOT EXISTS d1_migrations (
  id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT UNIQUE, applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL)`;

export async function pendingMigrations() {
  const db = database();
  const log = await db.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'd1_migrations'").first();
  if (!log) return migrations;
  const { results } = await db.prepare('SELECT name FROM d1_migrations').all<{ name: string }>();
  const done = new Set(results.map((row) => row.name));
  return migrations.filter(({ name }) => !done.has(name));
}

export async function migrate() {
  const db = database();
  const pending = await pendingMigrations();
  await db.prepare(LOG).run();
  for (const { name, sql } of pending) {
    const statements = sql
      .split(/;\s*(?:\n\s*\n|$)/)
      .map((part) => part.trim())
      .filter(Boolean);
    // A batch is one transaction: a file is applied completely or not at all.
    await db.batch([...statements.map((part) => db.prepare(part)), db.prepare('INSERT INTO d1_migrations (name) VALUES (?)').bind(name)]);
  }
  const first = await db.prepare('SELECT 1 FROM posts LIMIT 1').first();
  if (first) return;
  await createPost(firstNote, 'terbit', '2026-08-22T00:00:00.000Z');
  for (const topic of plannedTopics) await createPost(topic, 'rencana');
}
