-- 2026-12-08: a game can carry a vertical (9:16) commercial too. Coffee Time Adventures gets the Crumpet Cemetery reel.
ALTER TABLE games ADD COLUMN reel TEXT NOT NULL DEFAULT '';
ALTER TABLE games ADD COLUMN reel_poster TEXT NOT NULL DEFAULT '';
UPDATE games SET reel = '/video/coffee-time-adventures-cemetery-short-2.mp4', reel_poster = '/img/coffee-time-adventures-cemetery-poster-1.webp' WHERE kind = '3d' AND title = 'Coffee Time Adventures' AND reel = ''
