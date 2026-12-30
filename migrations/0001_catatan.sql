-- Statements are separated by an empty line; src/lib/setup.ts splits on that.
-- One row per note. body_md and body_html are JSON objects keyed by section.
CREATE TABLE IF NOT EXISTS posts (
  id INTEGER PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  accent TEXT NOT NULL DEFAULT 'hijau' CHECK (accent IN ('hijau', 'biru', 'oranye', 'cokelat')),
  status TEXT NOT NULL DEFAULT 'draf' CHECK (status IN ('draf', 'rencana', 'terbit')),
  filled TEXT NOT NULL DEFAULT '000000',
  body_md TEXT NOT NULL DEFAULT '{}' CHECK (json_valid(body_md)),
  body_html TEXT NOT NULL DEFAULT '{}' CHECK (json_valid(body_html)),
  version INTEGER NOT NULL DEFAULT 1,
  published_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  CHECK (status <> 'terbit' OR published_at IS NOT NULL)
);

CREATE INDEX IF NOT EXISTS posts_status ON posts (status, published_at);

-- A copy of every saved version, so an edit can always be undone.
CREATE TABLE IF NOT EXISTS revisions (
  post_id INTEGER NOT NULL REFERENCES posts (id) ON DELETE CASCADE,
  version INTEGER NOT NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  body_md TEXT NOT NULL,
  saved_at TEXT NOT NULL,
  PRIMARY KEY (post_id, version)
);
