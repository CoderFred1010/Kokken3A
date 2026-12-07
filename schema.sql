CREATE TABLE IF NOT EXISTS meetings (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  date       TEXT NOT NULL,          -- YYYY-MM-DD
  time       TEXT,                   -- HH:MM, NULL = tidspunkt følger
  title      TEXT NOT NULL,
  note       TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_meetings_date ON meetings(date, time);

-- Indstillinger der kan rettes fra siden (køleskabsfordeling, rengøringsgrupper).
-- value er JSON. Mangler en nøgle, bruges standardværdien fra public/content.js.
CREATE TABLE IF NOT EXISTS settings (
  key        TEXT PRIMARY KEY,
  value      TEXT NOT NULL,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
