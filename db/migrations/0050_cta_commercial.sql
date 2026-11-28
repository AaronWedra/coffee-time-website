-- 2026-11-28: the first Coffee Time Adventures commercial sits on the game's picture in the Arcade, like the AR games' commercials.
UPDATE games SET commercial = '/video/coffee-time-adventures-commercial-1.mp4', commercial_poster = '/img/coffee-time-adventures-commercial-poster-1.webp' WHERE kind = '3d' AND title = 'Coffee Time Adventures' AND commercial = ''
