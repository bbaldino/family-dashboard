-- Items pinned to the Media page's Quick Dials, shared by every screen.
-- Display fields are stored with the pin, as the explicit-play log does, so
-- the shelf renders without asking MA about each one.
CREATE TABLE IF NOT EXISTS music_pins (
    uri TEXT PRIMARY KEY,
    media_type TEXT NOT NULL DEFAULT '',
    name TEXT NOT NULL DEFAULT '',
    artist TEXT,
    album TEXT,
    image_url TEXT,
    artist_uri TEXT,
    album_uri TEXT,
    pinned_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now'))
);
