-- Migration to support arbitrary strings in lineups and repertoires

-- Lineups: Replace IDs with names
CREATE TABLE new_service_lineups (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    service_id INTEGER NOT NULL REFERENCES worship_services(id),
    musician_name TEXT NOT NULL,
    instrument_name TEXT NOT NULL
);

-- Repertoires: Replace song_id with title + links
CREATE TABLE new_service_repertoires (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    service_id INTEGER NOT NULL REFERENCES worship_services(id),
    song_title TEXT NOT NULL,
    dropbox_link TEXT NOT NULL,
    audio_link TEXT NOT NULL,
    display_order INTEGER NOT NULL
);

-- Drop old tables and rename new ones
DROP TABLE service_lineups;
DROP TABLE service_repertoires;
ALTER TABLE new_service_lineups RENAME TO service_lineups;
ALTER TABLE new_service_repertoires RENAME TO service_repertoires;
