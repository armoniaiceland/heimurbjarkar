-- Heimur Bjarkar: grunnskema
-- Textar sem eru þýddir eru geymdir sem JSON, t.d. {"is":"Hótel","en":"Hotel"}.
-- Þannig má bæta við tungumáli án þess að breyta skemanu.

CREATE TABLE countries (
  code TEXT PRIMARY KEY,            -- ISO 3166-1 alpha-2, t.d. 'IS', 'DK'
  name_json TEXT NOT NULL
);

CREATE TABLE cities (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  country_code TEXT NOT NULL REFERENCES countries(code),
  slug TEXT NOT NULL UNIQUE,
  name_json TEXT NOT NULL
);
CREATE INDEX idx_cities_country ON cities(country_code);

CREATE TABLE categories (
  slug TEXT PRIMARY KEY,
  name_json TEXT NOT NULL,
  sort INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE feature_groups (
  key TEXT PRIMARY KEY,
  label_json TEXT NOT NULL,
  sort INTEGER NOT NULL DEFAULT 0
);

-- Skilgreiningar á aðgengisþáttum. Nýjum þáttum má bæta við án kóðabreytinga.
CREATE TABLE features (
  key TEXT PRIMARY KEY,
  group_key TEXT NOT NULL REFERENCES feature_groups(key),
  type TEXT NOT NULL CHECK (type IN ('bool', 'number', 'text')),
  unit TEXT,                        -- 'cm', 'm', 'stk'
  label_json TEXT NOT NULL,
  help_json TEXT,
  filter TEXT CHECK (filter IN ('bool', 'min', 'max')), -- NULL = ekki í leit
  sort INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE places (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  category_slug TEXT NOT NULL REFERENCES categories(slug),
  city_id INTEGER NOT NULL REFERENCES cities(id),
  address TEXT,
  lat REAL,
  lng REAL,
  website TEXT,
  phone TEXT,
  email TEXT,
  description_json TEXT NOT NULL DEFAULT '{}',
  price_json TEXT NOT NULL DEFAULT '{}',
  verified_at TEXT,                 -- YYYY-MM-DD: síðasta staðfesting upplýsinga
  verified_note_json TEXT NOT NULL DEFAULT '{}', -- t.d. "Björk heimsótti staðinn"
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published')),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX idx_places_city ON places(city_id);
CREATE INDEX idx_places_category ON places(category_slug);
CREATE INDEX idx_places_status ON places(status);

-- Gildi hvers þáttar fyrir hvern stað. Þáttur sem vantar = óþekkt.
-- bool: '1' eða '0'. number: tala sem texti. text: JSON eftir tungumálum.
CREATE TABLE place_features (
  place_id INTEGER NOT NULL REFERENCES places(id) ON DELETE CASCADE,
  feature_key TEXT NOT NULL REFERENCES features(key),
  value TEXT NOT NULL,
  note_json TEXT NOT NULL DEFAULT '{}',
  PRIMARY KEY (place_id, feature_key)
);
CREATE INDEX idx_pf_feature ON place_features(feature_key, value);

CREATE TABLE stories (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT NOT NULL UNIQUE,
  title_json TEXT NOT NULL DEFAULT '{}',
  excerpt_json TEXT NOT NULL DEFAULT '{}',
  body_json TEXT NOT NULL DEFAULT '{}', -- Markdown eftir tungumálum
  city_id INTEGER REFERENCES cities(id),
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published')),
  published_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE photos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  r2_key TEXT NOT NULL UNIQUE,
  place_id INTEGER REFERENCES places(id) ON DELETE CASCADE,
  story_id INTEGER REFERENCES stories(id) ON DELETE CASCADE,
  alt_json TEXT NOT NULL DEFAULT '{}',
  sort INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX idx_photos_place ON photos(place_id);
CREATE INDEX idx_photos_story ON photos(story_id);

-- Innsendingar frá almenningi. Birtast aldrei sjálfkrafa.
CREATE TABLE submissions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  kind TEXT NOT NULL CHECK (kind IN ('info', 'story', 'tip', 'correction', 'business')),
  name TEXT,
  email TEXT,
  organisation TEXT,
  place_name TEXT,
  city TEXT,
  country TEXT,
  message TEXT NOT NULL,
  photo_keys_json TEXT NOT NULL DEFAULT '[]',
  lang TEXT NOT NULL DEFAULT 'is',
  consent INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'done', 'archived')),
  admin_note TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX idx_submissions_status ON submissions(status, created_at);

-- Fastar síður (Um, Persónuvernd, Aðgengisyfirlýsing) sem Björk getur breytt.
CREATE TABLE pages (
  slug TEXT PRIMARY KEY,
  title_json TEXT NOT NULL DEFAULT '{}',
  body_json TEXT NOT NULL DEFAULT '{}', -- Markdown eftir tungumálum
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
