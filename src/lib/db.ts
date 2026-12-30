import { env } from 'cloudflare:workers';
import { renderBody } from './markdown';
import { filledFlags, type Accent, type Body, type Draft, type Status } from './note';

export interface Summary {
  id: number;
  slug: string;
  title: string;
  description: string;
  accent: Accent;
  status: Status;
  filled: string;
  published_at: string | null;
  updated_at: string;
}
export interface Post extends Summary {
  version: number;
  body: Body;
}

type Row = Summary & { version: number; body: string };

const SUMMARY = 'id, slug, title, description, accent, status, filled, published_at, updated_at';
/** Older revisions than this are removed when a note is saved. */
const KEEP_REVISIONS = 40;

export function database() {
  if (!env.DB) throw new Error('Database D1 belum terpasang di Worker ini.');
  return env.DB;
}

const parse = (row: Row | null): Post | null => row && { ...row, body: JSON.parse(row.body) as Body };

/** Everything the public may see: published notes, then planned topics (title and description only). */
export async function publicList() {
  const { results } = await database()
    .prepare(`SELECT ${SUMMARY} FROM posts WHERE status IN ('terbit', 'rencana') ORDER BY status = 'terbit' DESC, published_at DESC, id`)
    .all<Summary>();
  return results;
}

export const publicPost = async (slug: string) =>
  parse(await database().prepare(`SELECT ${SUMMARY}, version, body_html AS body FROM posts WHERE slug = ? AND status = 'terbit'`).bind(slug).first<Row>());

export async function adminList() {
  const { results } = await database().prepare(`SELECT ${SUMMARY} FROM posts ORDER BY updated_at DESC, id`).all<Summary>();
  return results;
}

export const adminPost = async (id: number) =>
  parse(await database().prepare(`SELECT ${SUMMARY}, version, body_md AS body FROM posts WHERE id = ?`).bind(id).first<Row>());

export async function revisionsOf(id: number) {
  const { results } = await database()
    .prepare('SELECT version, saved_at FROM revisions WHERE post_id = ? ORDER BY version DESC')
    .bind(id)
    .all<{ version: number; saved_at: string }>();
  return results;
}

export async function revision(id: number, version: number) {
  const row = await database()
    .prepare('SELECT title, description, body_md FROM revisions WHERE post_id = ? AND version = ?')
    .bind(id, version)
    .first<{ title: string; description: string; body_md: string }>();
  return row && { title: row.title, description: row.description, body: JSON.parse(row.body_md) as Body };
}

/** Is the address already used by another note? */
export const slugTaken = async (slug: string, id: number) =>
  Boolean(await database().prepare('SELECT 1 FROM posts WHERE slug = ? AND id <> ?').bind(slug, id).first());

const copyRevision = (id: number, version: number, now: string) =>
  database()
    .prepare(
      `INSERT OR IGNORE INTO revisions (post_id, version, title, description, body_md, saved_at)
       SELECT id, version, title, description, body_md, updated_at FROM posts WHERE id = ? AND version = ? AND updated_at = ?`,
    )
    .bind(id, version, now);

export async function createPost(draft: Draft, status: Status, publishedAt?: string) {
  const now = new Date().toISOString();
  const { meta } = await database()
    .prepare(
      `INSERT INTO posts (slug, title, description, accent, status, filled, body_md, body_html, published_at, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .bind(
      draft.slug,
      draft.title,
      draft.description,
      draft.accent,
      status,
      filledFlags(draft.body),
      JSON.stringify(draft.body),
      JSON.stringify(renderBody(draft.body)),
      status === 'terbit' ? (publishedAt ?? now) : null,
      now,
      now,
    )
    .run();
  await copyRevision(meta.last_row_id, 1, now).run();
  return meta.last_row_id;
}

/**
 * Saves only if nobody saved since the form was opened (`version` still matches).
 * Returns false when another tab was faster, so no work is overwritten silently.
 */
export async function updatePost(id: number, version: number, draft: Draft, status: Status) {
  const now = new Date().toISOString();
  const db = database();
  const [saved] = await db.batch([
    db
      .prepare(
        `UPDATE posts SET
           slug = CASE WHEN published_at IS NULL THEN ? ELSE slug END,
           title = ?, description = ?, accent = ?, status = ?, filled = ?, body_md = ?, body_html = ?,
           published_at = CASE WHEN ? = 'terbit' THEN COALESCE(published_at, ?) ELSE published_at END,
           version = version + 1, updated_at = ?
         WHERE id = ? AND version = ?`,
      )
      .bind(
        draft.slug,
        draft.title,
        draft.description,
        draft.accent,
        status,
        filledFlags(draft.body),
        JSON.stringify(draft.body),
        JSON.stringify(renderBody(draft.body)),
        status,
        now,
        now,
        id,
        version,
      ),
    copyRevision(id, version + 1, now),
    db.prepare('DELETE FROM revisions WHERE post_id = ? AND version <= ?').bind(id, version + 1 - KEEP_REVISIONS),
  ]);
  return saved.meta.changes > 0;
}

/** A published note must be withdrawn first, so nothing public disappears with one click. */
export async function deletePost(id: number, version: number) {
  const db = database();
  const [, removed] = await db.batch([
    db.prepare("DELETE FROM revisions WHERE post_id IN (SELECT id FROM posts WHERE id = ? AND version = ? AND status <> 'terbit')").bind(id, version),
    db.prepare("DELETE FROM posts WHERE id = ? AND version = ? AND status <> 'terbit'").bind(id, version),
  ]);
  return removed.meta.changes > 0;
}
