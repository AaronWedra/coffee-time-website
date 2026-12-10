-- 2026-12-10: a third vertical commercial (Crumpet Cemetery reel 3). The three reels stand side by side under the trailer.
ALTER TABLE games ADD COLUMN reel3 TEXT NOT NULL DEFAULT '';
ALTER TABLE games ADD COLUMN reel3_poster TEXT NOT NULL DEFAULT '';
UPDATE games SET reel3 = '/video/coffee-time-adventures-cemetery-short-4.mp4', reel3_poster = '/img/coffee-time-adventures-cemetery-poster-3.webp' WHERE kind = '3d' AND title = 'Coffee Time Adventures' AND reel3 = ''
