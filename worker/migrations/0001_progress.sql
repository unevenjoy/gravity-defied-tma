CREATE TABLE IF NOT EXISTS progress (
  user_id TEXT PRIMARY KEY,
  data TEXT NOT NULL,
  revision INTEGER NOT NULL DEFAULT 1,
  updated_at INTEGER NOT NULL,
  display_name TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS bests (
  track_id TEXT NOT NULL,
  user_id TEXT NOT NULL,
  time_ms INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  PRIMARY KEY (track_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_bests_track_time ON bests (track_id, time_ms);
