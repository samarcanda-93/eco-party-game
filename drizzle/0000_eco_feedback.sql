CREATE TABLE IF NOT EXISTS games (
 id TEXT PRIMARY KEY NOT NULL,
 group_hash TEXT NOT NULL,
 group_name TEXT NOT NULL,
 city TEXT NOT NULL,
 country TEXT NOT NULL,
 team_a TEXT NOT NULL,
 team_b TEXT NOT NULL,
 player_count INTEGER NOT NULL,
 mode TEXT NOT NULL,
 difficulty TEXT NOT NULL,
 card_count INTEGER NOT NULL,
 cards_json TEXT NOT NULL,
 started_at TEXT NOT NULL,
 completed_at TEXT,
 score_a INTEGER,
 score_b INTEGER,
 turns INTEGER
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS games_group_idx ON games(group_hash);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS feedback (
 id TEXT PRIMARY KEY NOT NULL,
 session_id TEXT,
 comment TEXT NOT NULL,
 mode TEXT NOT NULL,
 card_count INTEGER NOT NULL,
 created_at TEXT NOT NULL
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS feedback_created_idx ON feedback(created_at);
