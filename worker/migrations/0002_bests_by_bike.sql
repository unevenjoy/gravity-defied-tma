-- Per-bike records. Existing untagged records become the `legacy` class.
ALTER TABLE bests RENAME TO bests_without_bike;

CREATE TABLE bests (
  track_id TEXT NOT NULL,
  user_id TEXT NOT NULL,
  bike_id TEXT NOT NULL,
  time_ms INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  PRIMARY KEY (track_id, user_id, bike_id)
);

INSERT INTO bests (track_id, user_id, bike_id, time_ms, updated_at)
SELECT track_id, user_id, 'legacy', time_ms, updated_at
FROM bests_without_bike;

DROP TABLE bests_without_bike;

CREATE INDEX IF NOT EXISTS idx_bests_track_bike_time
  ON bests (track_id, bike_id, time_ms);
