CREATE TABLE IF NOT EXISTS public_sets (
  id TEXT PRIMARY KEY,
  source_set_id TEXT NOT NULL,
  owner_key TEXT NOT NULL,
  author TEXT NOT NULL,
  author_role TEXT NOT NULL,
  target_role TEXT NOT NULL,
  modes_json TEXT NOT NULL,
  set_json TEXT NOT NULL,
  published_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS public_sets_owner_source_target
  ON public_sets (owner_key, source_set_id, target_role);
CREATE INDEX IF NOT EXISTS public_sets_published_at
  ON public_sets (published_at DESC);

CREATE TABLE IF NOT EXISTS public_structures (
  id TEXT PRIMARY KEY,
  owner_key TEXT NOT NULL,
  author TEXT NOT NULL,
  target_role TEXT NOT NULL,
  version INTEGER NOT NULL,
  updated_at TEXT NOT NULL,
  path_key TEXT NOT NULL,
  structure_json TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS public_structures_owner_path_target
  ON public_structures (owner_key, path_key, target_role);
CREATE INDEX IF NOT EXISTS public_structures_updated_at
  ON public_structures (updated_at DESC);

