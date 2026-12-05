-- Stillingar sem Björk breytir í stjórnborðinu (/admin/settings):
-- mynd af henni, texti á forsíðu, stutt kynning og tenglar á samfélagsmiðla.
CREATE TABLE settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL DEFAULT ''
);

INSERT INTO settings (key, value) VALUES
  ('portrait_key', ''),
  ('portrait_alt_json', '{"is":"Björk","en":"Björk"}'),
  ('hero_title_json', '{"is":"Hæ, ég er Björk","en":"Hi, I''m Björk"}'),
  ('hero_text_json', '{"is":"Ég ferðast um heiminn og segi frá því hvernig aðgengið er í raun og veru: þrep, hurðir, salerni, samgöngur og allt hitt sem skiptir máli. Hér finnur þú ferðasögurnar mínar og upplýsingar um staði sem þú getur treyst.","en":"I travel the world and share what accessibility is really like: steps, doors, toilets, transport and everything else that matters. Here you''ll find my travel stories and information about places you can trust."}'),
  ('bio_json', '{"is":"Björk heldur úti Heimi Bjarkar til að gera ferðalög auðveldari fyrir alla sem þurfa að vita um aðgengi áður en lagt er af stað.","en":"Björk runs Heimur Bjarkar to make travel easier for everyone who needs to know about accessibility before setting off."}'),
  ('instagram_url', ''),
  ('facebook_url', ''),
  ('youtube_url', '');
