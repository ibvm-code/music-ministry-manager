INSERT INTO instruments (name) VALUES ('Voz'), ('Teclado'), ('Violão'), ('Guitarra'), ('Baixo'), ('Bateria');

INSERT INTO musicians (name) VALUES ('João Silva'), ('Maria Souza'), ('Pedro Santos'), ('Ana Lima');

INSERT INTO songs (title, artist, dropbox_link, audio_link) VALUES 
('Bondade de Deus', 'Isaías Saad', 'https://www.dropbox.com/sh/example1', 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3'),
('Vitorioso És', 'Gabriel Guedes', 'https://www.dropbox.com/sh/example2', 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3'),
('A Ele a Glória', 'Diante do Trono', 'https://www.dropbox.com/sh/example3', 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3');

INSERT INTO worship_services (date_time, name, description) VALUES 
('2026-04-12 10:00:00', 'Culto de Domingo - Manhã', 'Culto de Celebração de Páscoa');

INSERT INTO service_lineups (service_id, musician_id, instrument_id) VALUES 
(1, 1, 1), -- João Silva (Voz)
(1, 2, 2), -- Maria Souza (Teclado)
(1, 3, 5), -- Pedro Santos (Baixo)
(1, 4, 6); -- Ana Lima (Bateria)

INSERT INTO service_repertoires (service_id, song_id, display_order) VALUES 
(1, 1, 1),
(1, 2, 2),
(1, 3, 3);
