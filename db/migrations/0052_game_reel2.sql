-- 2026-12-08: a second vertical commercial. The two reels stand side by side under the trailer.
ALTER TABLE games ADD COLUMN reel2 TEXT NOT NULL DEFAULT '';
ALTER TABLE games ADD COLUMN reel2_poster TEXT NOT NULL DEFAULT '';
UPDATE games SET reel2 = '/video/coffee-time-adventures-cemetery-short-3.mp4', reel2_poster = '/img/coffee-time-adventures-cemetery-poster-2.webp' WHERE kind = '3d' AND title = 'Coffee Time Adventures' AND reel2 = ''
