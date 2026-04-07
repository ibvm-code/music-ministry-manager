CREATE TABLE users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL
);

INSERT INTO users (username, password_hash) VALUES ('admin', '$2b$12$sMIVD/0mY1P1zETnUsUcy.Lfi5XeX3b8K4IwcffQOAsPTBVnykkzO');
