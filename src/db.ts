import type { Category, City, Country, Feature, FeatureGroup, Page, Photo, PlaceFeature, PlaceRow, Story } from './types'

const PLACE_SELECT = `
  SELECT p.*, c.name_json AS city_name_json, c.slug AS city_slug, c.country_code,
         co.name_json AS country_name_json, cat.name_json AS category_name_json,
         (SELECT r2_key FROM photos ph WHERE ph.place_id = p.id ORDER BY sort, id LIMIT 1) AS cover_key,
         (SELECT alt_json FROM photos ph WHERE ph.place_id = p.id ORDER BY sort, id LIMIT 1) AS cover_alt_json
  FROM places p
  JOIN cities c ON c.id = p.city_id
  JOIN countries co ON co.code = c.country_code
  JOIN categories cat ON cat.slug = p.category_slug`

export type Reference = {
  countries: Country[]
  cities: City[]
  categories: Category[]
  groups: FeatureGroup[]
  features: Feature[]
}

export async function loadReference(db: D1Database): Promise<Reference> {
  const [countries, cities, categories, groups, features] = await db.batch([
    db.prepare('SELECT * FROM countries ORDER BY code'),
    db.prepare('SELECT * FROM cities ORDER BY slug'),
    db.prepare('SELECT * FROM categories ORDER BY sort'),
    db.prepare('SELECT * FROM feature_groups ORDER BY sort'),
    db.prepare('SELECT * FROM features ORDER BY sort'),
  ])
  return {
    countries: countries.results as Country[],
    cities: cities.results as City[],
    categories: categories.results as Category[],
    groups: groups.results as FeatureGroup[],
    features: features.results as Feature[],
  }
}

export type SearchQuery = {
  q?: string
  country?: string
  city?: string
  category?: string
  boolFeatures: string[]
  numeric: Record<string, number>
}

export function parseSearch(url: URL, features: Feature[]): SearchQuery {
  const sp = url.searchParams
  const keys = new Set(features.filter((f) => f.filter === 'bool').map((f) => f.key))
  const numeric: Record<string, number> = {}
  for (const f of features) {
    if (f.filter !== 'min' && f.filter !== 'max') continue
    const v = sp.get('n_' + f.key)
    if (v && v.trim() !== '' && !isNaN(Number(v))) numeric[f.key] = Number(v)
  }
  return {
    q: sp.get('q')?.trim() || undefined,
    country: sp.get('country') || undefined,
    city: sp.get('city') || undefined,
    category: sp.get('category') || undefined,
    boolFeatures: sp.getAll('f').filter((k) => keys.has(k)),
    numeric,
  }
}

export async function searchPlaces(db: D1Database, sq: SearchQuery, features: Feature[], includeDrafts = false) {
  const where: string[] = []
  const args: unknown[] = []
  if (!includeDrafts) where.push(`p.status = 'published'`)
  if (sq.country) {
    where.push('c.country_code = ?')
    args.push(sq.country)
  }
  if (sq.city) {
    where.push('c.slug = ?')
    args.push(sq.city)
  }
  if (sq.category) {
    where.push('p.category_slug = ?')
    args.push(sq.category)
  }
  if (sq.q) {
    where.push('(p.name LIKE ? OR p.description_json LIKE ? OR p.address LIKE ?)')
    const like = `%${sq.q}%`
    args.push(like, like, like)
  }
  for (const key of sq.boolFeatures) {
    where.push(`EXISTS (SELECT 1 FROM place_features pf WHERE pf.place_id = p.id AND pf.feature_key = ? AND pf.value = '1')`)
    args.push(key)
  }
  for (const [key, val] of Object.entries(sq.numeric)) {
    const f = features.find((x) => x.key === key)
    if (!f) continue
    const op = f.filter === 'min' ? '>=' : '<='
    where.push(
      `EXISTS (SELECT 1 FROM place_features pf WHERE pf.place_id = p.id AND pf.feature_key = ? AND CAST(pf.value AS REAL) ${op} ?)`,
    )
    args.push(key, val)
  }
  const sql = `${PLACE_SELECT} ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY p.name LIMIT 200`
  const res = await db.prepare(sql).bind(...args).all<PlaceRow>()
  return res.results
}

export async function getPlace(db: D1Database, slug: string, includeDrafts = false) {
  return db
    .prepare(`${PLACE_SELECT} WHERE p.slug = ? ${includeDrafts ? '' : `AND p.status = 'published'`}`)
    .bind(slug)
    .first<PlaceRow>()
}

export async function getPlaceById(db: D1Database, id: number) {
  return db.prepare(`${PLACE_SELECT} WHERE p.id = ?`).bind(id).first<PlaceRow>()
}

export async function getPlaceFeatures(db: D1Database, placeIds: number[]) {
  if (!placeIds.length) return [] as PlaceFeature[]
  const res = await db
    .prepare(`SELECT * FROM place_features WHERE place_id IN (${placeIds.map(() => '?').join(',')})`)
    .bind(...placeIds)
    .all<PlaceFeature>()
  return res.results
}

export async function getPhotos(db: D1Database, by: 'place_id' | 'story_id', id: number) {
  const res = await db.prepare(`SELECT * FROM photos WHERE ${by} = ? ORDER BY sort, id`).bind(id).all<Photo>()
  return res.results
}

export type StoryRow = Story & {
  cover_key: string | null
  cover_alt_json: string | null
  city_name_json: string | null
  country_code: string | null
  country_name_json: string | null
}

export async function listStories(db: D1Database, includeDrafts = false, limit = 100, country?: string) {
  const where: string[] = []
  const binds: (string | number)[] = []
  if (!includeDrafts) where.push(`s.status = 'published'`)
  if (country) {
    where.push('c.country_code = ?')
    binds.push(country)
  }
  const res = await db
    .prepare(
      `SELECT s.*, (SELECT r2_key FROM photos ph WHERE ph.story_id = s.id ORDER BY sort, id LIMIT 1) AS cover_key,
              (SELECT alt_json FROM photos ph WHERE ph.story_id = s.id ORDER BY sort, id LIMIT 1) AS cover_alt_json,
              c.name_json AS city_name_json, c.country_code, co.name_json AS country_name_json
       FROM stories s
       LEFT JOIN cities c ON c.id = s.city_id
       LEFT JOIN countries co ON co.code = c.country_code
       ${where.length ? 'WHERE ' + where.join(' AND ') : ''}
       ORDER BY COALESCE(s.published_at, s.created_at) DESC LIMIT ?`,
    )
    .bind(...binds, limit)
    .all<StoryRow>()
  return res.results
}

export type Destination = {
  code: string
  name_json: string
  stories: number
  places: number
  cities: { slug: string; name_json: string; stories: number; places: number }[]
}

/** Lönd og borgir sem hafa birtar ferðasögur eða staði, með fjölda. */
export async function listDestinations(db: D1Database): Promise<Destination[]> {
  const res = await db
    .prepare(
      `SELECT co.code, co.name_json AS country_name_json, c.slug, c.name_json AS city_name_json,
              (SELECT COUNT(*) FROM stories s WHERE s.city_id = c.id AND s.status = 'published') AS stories,
              (SELECT COUNT(*) FROM places p WHERE p.city_id = c.id AND p.status = 'published') AS places
       FROM cities c JOIN countries co ON co.code = c.country_code`,
    )
    .all<{ code: string; country_name_json: string; slug: string; city_name_json: string; stories: number; places: number }>()
  const map = new Map<string, Destination>()
  for (const r of res.results) {
    if (!r.stories && !r.places) continue
    let d = map.get(r.code)
    if (!d) map.set(r.code, (d = { code: r.code, name_json: r.country_name_json, stories: 0, places: 0, cities: [] }))
    d.stories += r.stories
    d.places += r.places
    d.cities.push({ slug: r.slug, name_json: r.city_name_json, stories: r.stories, places: r.places })
  }
  return [...map.values()]
}

export type Settings = {
  portrait_key: string
  portrait_alt_json: string
  hero_title_json: string
  hero_text_json: string
  bio_json: string
  instagram_url: string
  facebook_url: string
  youtube_url: string
  /** '1' ef vefurinn er læstur og gestir sjá aðeins síðuna „Í smíðum“ */
  site_locked: string
}

export const SETTING_KEYS: (keyof Settings)[] = [
  'portrait_key',
  'portrait_alt_json',
  'hero_title_json',
  'hero_text_json',
  'bio_json',
  'instagram_url',
  'facebook_url',
  'youtube_url',
  'site_locked',
]

export async function getSettings(db: D1Database): Promise<Settings> {
  const res = await db.prepare('SELECT key, value FROM settings').all<{ key: string; value: string }>()
  const out = Object.fromEntries(SETTING_KEYS.map((k) => [k, ''])) as Settings
  for (const r of res.results) if ((SETTING_KEYS as string[]).includes(r.key)) out[r.key as keyof Settings] = r.value
  return out
}

export async function getStory(db: D1Database, slug: string, includeDrafts = false) {
  return db
    .prepare(`SELECT * FROM stories WHERE slug = ? ${includeDrafts ? '' : `AND status = 'published'`}`)
    .bind(slug)
    .first<Story>()
}

export async function getPage(db: D1Database, slug: string) {
  return db.prepare('SELECT * FROM pages WHERE slug = ?').bind(slug).first<Page>()
}

/** Býr til vefslóðarvænt heiti: "Hótel Höfn" -> "hotel-hofn". */
export function slugify(s: string): string {
  const map: Record<string, string> = { þ: 'th', æ: 'ae', ð: 'd', ö: 'o', ø: 'o', å: 'a', ß: 'ss' }
  return s
    .toLowerCase()
    .replace(/[þæðöøåß]/g, (ch) => map[ch] ?? ch)
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)
}

export async function uniqueSlug(db: D1Database, table: 'places' | 'stories' | 'cities', base: string, exceptId?: number) {
  let slug = slugify(base) || 'item'
  for (let i = 2; ; i++) {
    const row = await db
      .prepare(`SELECT id FROM ${table} WHERE slug = ? ${exceptId ? 'AND id != ?' : ''}`)
      .bind(...(exceptId ? [slug, exceptId] : [slug]))
      .first()
    if (!row) return slug
    slug = `${slugify(base)}-${i}`
  }
}
