import { Hono, type Context } from 'hono'
import { csrf } from 'hono/csrf'
import type { Child } from 'hono/jsx'
import { LANGS } from '../i18n'
import type { Env, Page, Story, Submission } from '../types'
import { getPhotos, getSettings, getPlaceById, getPlaceFeatures, loadReference, searchPlaces, uniqueSlug } from '../db'
import { endSession, passwordMatches, requireAdmin, startSession } from './auth'
import {
  AdminLayout,
  Dashboard,
  LocationsPage,
  LoginPage,
  PageForm,
  PagesList,
  PlaceForm,
  PlaceList,
  SettingsForm,
  StoryForm,
  StoryList,
  SubmissionDetail,
  SubmissionList,
} from './views'

export const admin = new Hono<Env>()

admin.use('*', csrf())
admin.use('*', async (c, next) => {
  await next()
  c.header('cache-control', 'no-store')
  c.header('x-robots-tag', 'noindex')
})

const render = (c: Context<Env>, title: string, node: Child) =>
  c.html(
    <AdminLayout title={title} flash={c.req.query('saved') ? 'Vistað.' : undefined}>
      {node}
    </AdminLayout>,
  )

/** Les þýdda reiti úr formi: name_is, name_en ... -> JSON */
function langJson(form: FormData, name: string) {
  const obj: Record<string, string> = {}
  for (const l of LANGS) {
    const v = String(form.get(`${name}_${l}`) ?? '').trim()
    if (v) obj[l] = v
  }
  return JSON.stringify(obj)
}
const s = (form: FormData, k: string) => String(form.get(k) ?? '').trim()
const orNull = (v: string) => (v === '' ? null : v)
const isDate = (v: string) => /^\d{4}-\d{2}-\d{2}$/.test(v)

/* ---------- Innskráning ---------- */

admin.get('/login', (c) => c.html(<LoginPage />))

/* Lokun eftir rangar tilraunir:
   - 5 rangar tilraunir frá sama netbili á 15 mínútum loka á það í 15 mínútur.
   - 30 rangar tilraunir alls á 15 mínútum (t.d. frá mörgum tölvum í einu) loka á alla í 15 mínútur. */
const LOCK_WINDOW = 15 * 60 * 1000
const MAX_PER_IP = 5
const MAX_TOTAL = 30

async function loginBlocked(c: Context<Env>, ip: string) {
  const since = Date.now() - LOCK_WINDOW
  const [mine, all] = await c.env.DB.batch([
    c.env.DB.prepare('SELECT COUNT(*) AS n FROM login_attempts WHERE ip = ? AND at > ?').bind(ip, since),
    c.env.DB.prepare('SELECT COUNT(*) AS n FROM login_attempts WHERE at > ?').bind(since),
  ])
  const n = (r: D1Result) => (r.results[0] as { n: number }).n
  return n(mine) >= MAX_PER_IP || n(all) >= MAX_TOTAL
}

/** Netbil IP-tölu (/24 fyrir IPv4, /64 fyrir IPv6), svo ekki sé hægt að komast hjá lokun með því að skipta um tölu innan sama nets. */
function ipRange(ip: string) {
  if (ip.includes('.')) return ip.split('.').slice(0, 3).join('.') + '.0/24'
  if (ip.includes(':')) {
    const [head, tail = ''] = ip.split('::')
    const h = head ? head.split(':') : []
    const t = tail ? tail.split(':') : []
    const full = [...h, ...Array(Math.max(0, 8 - h.length - t.length)).fill('0'), ...t]
    return full.slice(0, 4).map((x) => x.toLowerCase().replace(/^0+(?=.)/, '')).join(':') + '::/64'
  }
  return 'unknown'
}

admin.post('/login', async (c) => {
  const ip = ipRange(c.req.header('cf-connecting-ip') || '')
  // Hægja á tilraunum til að giska á lykilorð
  await new Promise((r) => setTimeout(r, 400))
  if (await loginBlocked(c, ip)) {
    c.status(429)
    c.header('retry-after', String(LOCK_WINDOW / 1000))
    return c.html(<LoginPage blocked />)
  }
  const form = await c.req.formData()
  if (await passwordMatches(s(form, 'password'), c.env.ADMIN_PASSWORD)) {
    await c.env.DB.prepare('DELETE FROM login_attempts WHERE ip = ?').bind(ip).run()
    await startSession(c)
    return c.redirect('/admin', 303)
  }
  await c.env.DB.batch([
    c.env.DB.prepare('INSERT INTO login_attempts (ip, at) VALUES (?, ?)').bind(ip, Date.now()),
    c.env.DB.prepare('DELETE FROM login_attempts WHERE at < ?').bind(Date.now() - 24 * 3600 * 1000),
  ])
  c.status(401)
  return c.html(<LoginPage error />)
})

admin.post('/logout', (c) => {
  endSession(c)
  return c.redirect('/admin/login', 303)
})

admin.use('*', requireAdmin)

/* ---------- Myndir úr innsendingum (aðeins fyrir innskráða) ---------- */

admin.get('/media/*', async (c) => {
  const key = decodeURIComponent(c.req.path.slice('/admin/media/'.length))
  const obj = await c.env.MEDIA.get(key)
  if (!obj) return c.notFound()
  const headers = new Headers()
  obj.writeHttpMetadata(headers)
  headers.set('cache-control', 'private, max-age=3600')
  return new Response(obj.body, { headers })
})

/* ---------- Yfirlit ---------- */

admin.get('/', async (c) => {
  const db = c.env.DB
  const [counts, latest] = await db.batch([
    db.prepare(`SELECT
      (SELECT COUNT(*) FROM submissions WHERE status='new') AS newSubs,
      (SELECT COUNT(*) FROM places WHERE status='published') AS published,
      (SELECT COUNT(*) FROM places WHERE status='draft') AS drafts,
      (SELECT COUNT(*) FROM stories) AS stories`),
    db.prepare(`SELECT * FROM submissions WHERE status='new' ORDER BY created_at DESC LIMIT 10`),
  ])
  return render(c, 'Yfirlit', <Dashboard counts={(counts.results[0] ?? {}) as Record<string, number>} latest={latest.results as Submission[]} />)
})

/* ---------- Innsendingar ---------- */

admin.get('/submissions', async (c) => {
  const status = ['new', 'done', 'archived'].includes(c.req.query('status') ?? '') ? c.req.query('status')! : 'new'
  const rows = await c.env.DB.prepare('SELECT * FROM submissions WHERE status = ? ORDER BY created_at DESC LIMIT 500')
    .bind(status)
    .all<Submission>()
  return render(c, 'Innsendingar', <SubmissionList rows={rows.results} status={status} />)
})

admin.get('/submissions/:id', async (c) => {
  const sub = await c.env.DB.prepare('SELECT * FROM submissions WHERE id = ?').bind(Number(c.req.param('id'))).first<Submission>()
  if (!sub) return c.notFound()
  const ref = await loadReference(c.env.DB)
  return render(c, `Innsending #${sub.id}`, <SubmissionDetail s={sub} refs={ref} />)
})

admin.post('/submissions/:id', async (c) => {
  const id = Number(c.req.param('id'))
  const form = await c.req.formData()
  const status = ['new', 'done', 'archived'].includes(s(form, 'status')) ? s(form, 'status') : 'new'
  await c.env.DB.prepare('UPDATE submissions SET status = ?, admin_note = ? WHERE id = ?')
    .bind(status, orNull(s(form, 'admin_note')), id)
    .run()
  return c.redirect(`/admin/submissions/${id}?saved=1`, 303)
})

admin.post('/submissions/:id/delete', async (c) => {
  const id = Number(c.req.param('id'))
  const sub = await c.env.DB.prepare('SELECT photo_keys_json FROM submissions WHERE id = ?').bind(id).first<Submission>()
  if (sub) {
    const keys: string[] = JSON.parse(sub.photo_keys_json || '[]')
    if (keys.length) await c.env.MEDIA.delete(keys)
    await c.env.DB.prepare('DELETE FROM submissions WHERE id = ?').bind(id).run()
  }
  return c.redirect('/admin/submissions', 303)
})

admin.post('/submissions/:id/to-place', async (c) => {
  const id = Number(c.req.param('id'))
  const sub = await c.env.DB.prepare('SELECT * FROM submissions WHERE id = ?').bind(id).first<Submission>()
  if (!sub) return c.notFound()
  const form = await c.req.formData()
  const name = s(form, 'name') || sub.place_name || `Innsending ${id}`
  const slug = await uniqueSlug(c.env.DB, 'places', name)
  const desc = JSON.stringify({ [sub.lang]: sub.message })
  const res = await c.env.DB.prepare(
    `INSERT INTO places (slug, name, category_slug, city_id, description_json, status) VALUES (?, ?, ?, ?, ?, 'draft')`,
  )
    .bind(slug, name, s(form, 'category_slug'), Number(s(form, 'city_id')), desc)
    .run()
  const placeId = Number(res.meta.last_row_id)
  // Afrita myndir í opinbera möppu og tengja staðnum
  const keys: string[] = JSON.parse(sub.photo_keys_json || '[]')
  let sort = 0
  for (const k of keys) {
    const obj = await c.env.MEDIA.get(k)
    if (!obj) continue
    const newKey = `public/places/${placeId}/${k.split('/').pop()}`
    await c.env.MEDIA.put(newKey, obj.body, { httpMetadata: obj.httpMetadata })
    await c.env.DB.prepare('INSERT INTO photos (r2_key, place_id, sort) VALUES (?, ?, ?)').bind(newKey, placeId, sort++).run()
  }
  await c.env.DB.prepare(`UPDATE submissions SET status = 'done', admin_note = COALESCE(admin_note || char(10), '') || ? WHERE id = ?`)
    .bind(`Drög að stað búin til: ${name}`, id)
    .run()
  return c.redirect(`/admin/places/${placeId}?saved=1`, 303)
})

/* ---------- Staðir ---------- */

admin.get('/places', async (c) => {
  const ref = await loadReference(c.env.DB)
  const q = c.req.query('q') ?? ''
  const status = c.req.query('status') ?? ''
  let rows = await searchPlaces(c.env.DB, { q: q || undefined, boolFeatures: [], numeric: {} }, ref.features, true)
  if (status) rows = rows.filter((r) => r.status === status)
  return render(c, 'Staðir', <PlaceList rows={rows} q={q} status={status} />)
})

admin.get('/places/new', async (c) => {
  const ref = await loadReference(c.env.DB)
  return render(c, 'Nýr staður', <PlaceForm refs={ref} values={[]} photos={[]} />)
})

admin.get('/places/:id', async (c) => {
  const id = Number(c.req.param('id'))
  const place = await getPlaceById(c.env.DB, id)
  if (!place) return c.notFound()
  const [ref, values, photos] = await Promise.all([
    loadReference(c.env.DB),
    getPlaceFeatures(c.env.DB, [id]),
    getPhotos(c.env.DB, 'place_id', id),
  ])
  return render(c, place.name, <PlaceForm place={place} refs={ref} values={values} photos={photos} />)
})

async function savePlace(c: Context<Env>, id: number | null) {
  const form = await c.req.formData()
  const ref = await loadReference(c.env.DB)
  const name = s(form, 'name')
  const errors: string[] = []
  if (!name) errors.push('Nafn vantar.')
  if (!ref.categories.some((x) => x.slug === s(form, 'category_slug'))) errors.push('Veldu tegund.')
  if (!ref.cities.some((x) => x.id === Number(s(form, 'city_id')))) errors.push('Veldu borg.')
  const verified = s(form, 'verified_at')
  if (verified && !isDate(verified)) errors.push('Dagsetning staðfestingar er ekki gild.')
  const website = s(form, 'website')
  if (website && !/^https?:\/\//i.test(website)) errors.push('Vefsíða þarf að byrja á https://')
  if (errors.length) {
    const place = id ? await getPlaceById(c.env.DB, id) : undefined
    c.status(400)
    return render(c, 'Villa', <PlaceForm place={place ?? undefined} refs={ref} values={[]} photos={[]} errors={errors} />)
  }

  const fields = [
    name,
    s(form, 'category_slug'),
    Number(s(form, 'city_id')),
    orNull(s(form, 'address')),
    orNull(website),
    orNull(s(form, 'phone')),
    orNull(s(form, 'email')),
    langJson(form, 'description'),
    langJson(form, 'price'),
    orNull(verified),
    langJson(form, 'verified_note'),
    s(form, 'status') === 'published' ? 'published' : 'draft',
  ]
  if (id === null) {
    const slug = await uniqueSlug(c.env.DB, 'places', name)
    const res = await c.env.DB.prepare(
      `INSERT INTO places (name, category_slug, city_id, address, website, phone, email, description_json, price_json,
         verified_at, verified_note_json, status, slug) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
      .bind(...fields, slug)
      .run()
    id = Number(res.meta.last_row_id)
  } else {
    await c.env.DB.prepare(
      `UPDATE places SET name=?, category_slug=?, city_id=?, address=?, website=?, phone=?, email=?, description_json=?,
         price_json=?, verified_at=?, verified_note_json=?, status=?, updated_at=datetime('now') WHERE id=?`,
    )
      .bind(...fields, id)
      .run()
  }

  // Aðgengisþættir: eyða öllu og skrifa það sem er útfyllt
  const stmts = [c.env.DB.prepare('DELETE FROM place_features WHERE place_id = ?').bind(id)]
  for (const f of ref.features) {
    let value: string | null = null
    if (f.type === 'text') {
      const json = langJson(form, `feat_${f.key}`)
      value = json === '{}' ? null : json
    } else {
      const raw = s(form, `feat_${f.key}`)
      if (f.type === 'bool') value = raw === '1' || raw === '0' ? raw : null
      else value = raw !== '' && !isNaN(Number(raw)) ? String(Number(raw)) : null
    }
    if (value !== null)
      stmts.push(c.env.DB.prepare('INSERT INTO place_features (place_id, feature_key, value) VALUES (?, ?, ?)').bind(id, f.key, value))
  }
  await c.env.DB.batch(stmts)
  return c.redirect(`/admin/places/${id}?saved=1`, 303)
}

admin.post('/places/new', (c) => savePlace(c, null))
admin.post('/places/:id', (c) => savePlace(c, Number(c.req.param('id'))))

admin.post('/places/:id/delete', async (c) => {
  const id = Number(c.req.param('id'))
  const photos = await getPhotos(c.env.DB, 'place_id', id)
  if (photos.length) await c.env.MEDIA.delete(photos.map((p) => p.r2_key))
  await c.env.DB.batch([
    c.env.DB.prepare('DELETE FROM photos WHERE place_id = ?').bind(id),
    c.env.DB.prepare('DELETE FROM place_features WHERE place_id = ?').bind(id),
    c.env.DB.prepare('DELETE FROM places WHERE id = ?').bind(id),
  ])
  return c.redirect('/admin/places', 303)
})

/* ---------- Myndir á stöðum og í ferðasögum ---------- */

const IMG_EXT: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif', 'image/heic': 'heic', 'image/avif': 'avif' }

for (const kind of ['places', 'stories'] as const) {
  const col = kind === 'places' ? 'place_id' : 'story_id'

  admin.post(`/${kind}/:id/photos`, async (c) => {
    const id = Number(c.req.param('id'))
    const form = await c.req.formData()
    const files = form.getAll('photos').filter((f): f is File => f instanceof File && f.size > 0 && !!IMG_EXT[f.type])
    const max = await c.env.DB.prepare(`SELECT COALESCE(MAX(sort), -1) AS m FROM photos WHERE ${col} = ?`).bind(id).first<{ m: number }>()
    let sort = (max?.m ?? -1) + 1
    for (const f of files) {
      if (f.size > 20 * 1024 * 1024) continue
      const key = `public/${kind}/${id}/${crypto.randomUUID()}.${IMG_EXT[f.type]}`
      await c.env.MEDIA.put(key, f.stream(), { httpMetadata: { contentType: f.type } })
      await c.env.DB.prepare(`INSERT INTO photos (r2_key, ${col}, sort) VALUES (?, ?, ?)`).bind(key, id, sort++).run()
    }
    return c.redirect(`/admin/${kind}/${id}?saved=1#photos-h`, 303)
  })

  admin.post(`/${kind}/:id/photos/:photoId`, async (c) => {
    const id = Number(c.req.param('id'))
    const photoId = Number(c.req.param('photoId'))
    const form = await c.req.formData()
    const photo = await c.env.DB.prepare(`SELECT * FROM photos WHERE id = ? AND ${col} = ?`).bind(photoId, id).first<{ r2_key: string }>()
    if (!photo) return c.notFound()
    if (s(form, 'action') === 'delete') {
      await c.env.MEDIA.delete(photo.r2_key)
      await c.env.DB.prepare('DELETE FROM photos WHERE id = ?').bind(photoId).run()
    } else {
      await c.env.DB.prepare('UPDATE photos SET alt_json = ?, sort = ? WHERE id = ?')
        .bind(langJson(form, 'alt'), Number(s(form, 'sort')) || 0, photoId)
        .run()
    }
    return c.redirect(`/admin/${kind}/${id}?saved=1#photos-h`, 303)
  })
}

/* ---------- Ferðasögur ---------- */

admin.get('/stories', async (c) => {
  const rows = await c.env.DB.prepare('SELECT * FROM stories ORDER BY COALESCE(published_at, created_at) DESC').all<Story>()
  return render(c, 'Ferðasögur', <StoryList rows={rows.results} />)
})

admin.get('/stories/new', (c) => render(c, 'Ný ferðasaga', <StoryForm photos={[]} />))

admin.get('/stories/:id', async (c) => {
  const id = Number(c.req.param('id'))
  const story = await c.env.DB.prepare('SELECT * FROM stories WHERE id = ?').bind(id).first<Story>()
  if (!story) return c.notFound()
  const photos = await getPhotos(c.env.DB, 'story_id', id)
  return render(c, 'Ferðasaga', <StoryForm story={story} photos={photos} />)
})

async function saveStory(c: Context<Env>, id: number | null) {
  const form = await c.req.formData()
  const title = langJson(form, 'title')
  const status = s(form, 'status') === 'published' ? 'published' : 'draft'
  let published = s(form, 'published_at')
  if (published && !isDate(published)) published = ''
  if (status === 'published' && !published) published = new Date().toISOString().slice(0, 10)
  const vals = [title, langJson(form, 'excerpt'), langJson(form, 'body'), status, orNull(published)]
  if (id === null) {
    const base = Object.values(JSON.parse(title) as Record<string, string>)[0] || 'ferdasaga'
    const slug = await uniqueSlug(c.env.DB, 'stories', base)
    const res = await c.env.DB.prepare(
      'INSERT INTO stories (title_json, excerpt_json, body_json, status, published_at, slug) VALUES (?, ?, ?, ?, ?, ?)',
    )
      .bind(...vals, slug)
      .run()
    id = Number(res.meta.last_row_id)
  } else {
    await c.env.DB.prepare(
      `UPDATE stories SET title_json=?, excerpt_json=?, body_json=?, status=?, published_at=?, updated_at=datetime('now') WHERE id=?`,
    )
      .bind(...vals, id)
      .run()
  }
  return c.redirect(`/admin/stories/${id}?saved=1`, 303)
}

admin.post('/stories/new', (c) => saveStory(c, null))
admin.post('/stories/:id', (c) => saveStory(c, Number(c.req.param('id'))))

admin.post('/stories/:id/delete', async (c) => {
  const id = Number(c.req.param('id'))
  const photos = await getPhotos(c.env.DB, 'story_id', id)
  if (photos.length) await c.env.MEDIA.delete(photos.map((p) => p.r2_key))
  await c.env.DB.batch([
    c.env.DB.prepare('DELETE FROM photos WHERE story_id = ?').bind(id),
    c.env.DB.prepare('DELETE FROM stories WHERE id = ?').bind(id),
  ])
  return c.redirect('/admin/stories', 303)
})

/* ---------- Lönd og borgir ---------- */

admin.get('/locations', async (c) => {
  const ref = await loadReference(c.env.DB)
  return render(c, 'Lönd og borgir', <LocationsPage countries={ref.countries} cities={ref.cities} />)
})

admin.post('/locations/country', async (c) => {
  const form = await c.req.formData()
  const code = s(form, 'code').toUpperCase()
  const name = langJson(form, 'cname')
  if (/^[A-Z]{2}$/.test(code) && name !== '{}')
    await c.env.DB.prepare('INSERT OR REPLACE INTO countries (code, name_json) VALUES (?, ?)').bind(code, name).run()
  return c.redirect('/admin/locations?saved=1', 303)
})

admin.post('/locations/city', async (c) => {
  const form = await c.req.formData()
  const name = langJson(form, 'cityname')
  const obj = JSON.parse(name) as Record<string, string>
  const base = obj.is || obj.en || Object.values(obj)[0]
  if (base) {
    const slug = await uniqueSlug(c.env.DB, 'cities', base)
    await c.env.DB.prepare('INSERT INTO cities (country_code, slug, name_json) VALUES (?, ?, ?)')
      .bind(s(form, 'country_code'), slug, name)
      .run()
  }
  return c.redirect('/admin/locations?saved=1', 303)
})

/* ---------- Fastar síður ---------- */

admin.get('/pages', async (c) => {
  const rows = await c.env.DB.prepare('SELECT * FROM pages ORDER BY slug').all<Page>()
  return render(c, 'Síður', <PagesList pages={rows.results} />)
})

admin.get('/pages/:slug', async (c) => {
  const page = await c.env.DB.prepare('SELECT * FROM pages WHERE slug = ?').bind(c.req.param('slug')).first<Page>()
  if (!page) return c.notFound()
  return render(c, 'Síða', <PageForm page={page} />)
})

admin.post('/pages/:slug', async (c) => {
  const form = await c.req.formData()
  await c.env.DB.prepare(`UPDATE pages SET title_json = ?, body_json = ?, updated_at = datetime('now') WHERE slug = ?`)
    .bind(langJson(form, 'title'), langJson(form, 'body'), c.req.param('slug'))
    .run()
  return c.redirect(`/admin/pages/${c.req.param('slug')}?saved=1`, 303)
})


/* ---------- Stillingar ---------- */

const setSetting = (c: Context<Env>, key: string, value: string) =>
  c.env.DB.prepare('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value').bind(key, value)

admin.get('/settings', async (c) => render(c, 'Forsíða og Björk', <SettingsForm settings={await getSettings(c.env.DB)} />))

admin.post('/settings', async (c) => {
  const form = await c.req.formData()
  const url = (k: string) => (/^https:\/\/[^\s"<>]+$/.test(s(form, k)) ? s(form, k) : '')
  await c.env.DB.batch([
    setSetting(c, 'portrait_alt_json', langJson(form, 'portrait_alt')),
    setSetting(c, 'hero_title_json', langJson(form, 'hero_title')),
    setSetting(c, 'hero_text_json', langJson(form, 'hero_text')),
    setSetting(c, 'bio_json', langJson(form, 'bio')),
    setSetting(c, 'instagram_url', url('instagram_url')),
    setSetting(c, 'facebook_url', url('facebook_url')),
    setSetting(c, 'youtube_url', url('youtube_url')),
  ])
  return c.redirect('/admin/settings?saved=1', 303)
})

admin.post('/settings/lock', async (c) => {
  const form = await c.req.formData()
  await setSetting(c, 'site_locked', s(form, 'locked') === '1' ? '1' : '0').run()
  return c.redirect('/admin/settings?saved=1', 303)
})

const PORTRAIT_EXT: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/avif': 'avif' }

admin.post('/settings/portrait', async (c) => {
  const form = await c.req.formData()
  const f = form.get('portrait')
  if (!(f instanceof File) || !f.size || !PORTRAIT_EXT[f.type] || f.size > 20 * 1024 * 1024) return c.redirect('/admin/settings', 303)
  const old = (await getSettings(c.env.DB)).portrait_key
  // Nýtt nafn í hvert sinn, því myndir eru geymdar í skyndiminni í heilt ár
  const key = `public/site/portrait-${crypto.randomUUID()}.${PORTRAIT_EXT[f.type]}`
  await c.env.MEDIA.put(key, f.stream(), { httpMetadata: { contentType: f.type } })
  await setSetting(c, 'portrait_key', key).run()
  if (old) await c.env.MEDIA.delete(old)
  return c.redirect('/admin/settings?saved=1', 303)
})

admin.post('/settings/portrait/delete', async (c) => {
  const old = (await getSettings(c.env.DB)).portrait_key
  if (old) await c.env.MEDIA.delete(old)
  await setSetting(c, 'portrait_key', '').run()
  return c.redirect('/admin/settings?saved=1', 303)
})
