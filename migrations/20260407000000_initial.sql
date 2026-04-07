CREATE TABLE instruments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL
);

CREATE TABLE musicians (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL
);

CREATE TABLE musician_instruments (
    musician_id INTEGER NOT NULL REFERENCES musicians(id),
    instrument_id INTEGER NOT NULL REFERENCES instruments(id),
    PRIMARY KEY (musician_id, instrument_id)
);

CREATE TABLE songs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    artist TEXT NOT NULL,
    dropbox_link TEXT NOT NULL,
    audio_link TEXT NOT NULL
);

CREATE TABLE worship_services (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    date_time DATETIME NOT NULL,
    name TEXT NOT NULL,
    description TEXT
);

CREATE TABLE service_lineups (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    service_id INTEGER NOT NULL REFERENCES worship_services(id),
    musician_id INTEGER NOT NULL REFERENCES musicians(id),
    instrument_id INTEGER NOT NULL REFERENCES instruments(id)
);

CREATE TABLE service_repertoires (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    service_id INTEGER NOT NULL REFERENCES worship_services(id),
    song_id INTEGER NOT NULL REFERENCES songs(id),
    display_order INTEGER NOT NULL
);
