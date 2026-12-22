-- First-party behaviour analytics (pseudonymous, no IPs or raw user agents).
CREATE TABLE IF NOT EXISTS events (
	id INTEGER PRIMARY KEY AUTOINCREMENT,
	ts INTEGER NOT NULL,
	visitor_id TEXT,
	session_id TEXT,
	event TEXT NOT NULL,
	path TEXT,
	source TEXT,
	referrer TEXT,
	country TEXT,
	device TEXT,
	viewport_w INTEGER,
	label TEXT,
	value REAL,
	duration_ms INTEGER,
	meta TEXT
);

CREATE INDEX IF NOT EXISTS idx_events_ts ON events (ts);
CREATE INDEX IF NOT EXISTS idx_events_event_ts ON events (event, ts);
CREATE INDEX IF NOT EXISTS idx_events_session ON events (session_id);

CREATE TABLE IF NOT EXISTS settings (
	key TEXT PRIMARY KEY,
	value TEXT NOT NULL
);
