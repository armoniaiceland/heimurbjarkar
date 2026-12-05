import { Hono } from 'hono'
import { HTTPException } from 'hono/http-exception'
import { secureHeaders } from 'hono/secure-headers'
import { DEFAULT_LANG, dict, isLang, tr, type Lang } from './i18n'
import type { Env } from './types'
import {
  getPage,
  getSettings,
  listDestinations,
  type Settings,
  getPhotos,
  getPlace,
  getPlaceFeatures,
  getStory,
  listStories,
  loadReference,
  parseSearch,
  searchPlaces,
} from './db'
import { Layout } from './views/layout'
import {
  BusinessPage,
  DestinationsPage,
  HomePage,
  NotFound,
  PlacePage,
  SearchPage,
  StaticPage,
  StoriesPage,
  StoryPage,
} from './views/public'
import { SUBMISSION_KINDS, SubmitPage, ThanksPage, type SubmitValues } from './views/submit'
import { admin } from './admin/routes'
import { notifyNewSubmission } from './mail'
import { serveStatic } from './static'
import { ComingSoon } from './views/coming-soon'
import { isAdmin } from './admin/auth'

const app = new Hono<Env>()

app.use(
  '*',
  secureHeaders({
    contentSecurityPolicy: {
      defaultSrc: ["'self'"],
      imgSrc: ["'self'", 'data:', 'https:'],
      styleSrc: ["'self'"],
      scriptSrc: ["'self'"],
      formAction: ["'self'"],
      frameAncestors: ["'none'"],
    },
    referrerPolicy: 'strict-origin-when-cross-origin',
  }),
)

serveStatic(app)

/** Tungumál fyrir þann sem kemur á forsíðuna án tungumáls í slóðinni:
    íslenska fyrir gesti á Íslandi (land frá Cloudflare) og þá sem biðja um íslensku í vafranum,
    annars enska. */
function preferredLang(c: { req: { raw: Request; header: (n: string) => string | undefined } }): Lang {
  if ((c.req.raw.cf as { country?: string } | undefined)?.country === 'IS') return 'is'
  const al = (c.req.header('accept-language') || '').toLowerCase()
  if (/(^|,)\s*is(-|;|,|$)/.test(al)) return 'is'
  return al ? 'en' : DEFAULT_LANG
}

/* Læsing á meðan vefurinn er í smíðum (stillt á /admin/settings).
   Gestir sjá aðeins síðuna „Í smíðum“; innskráð sjá allan vefinn. */
const ALWAYS_OPEN = /^\/(admin(\/|$)|media\/|fonts\/|styles\.css$|favicon\.svg$)/
app.use('*', async (c, next) => {
  if (ALWAYS_OPEN.test(c.req.path)) return next()
  const settings = await getSettings(c.env.DB)
  if (settings.site_locked !== '1') return next()
  if (await isAdmin(c)) {
    c.set('preview', true)
    return next()
  }
  c.header('cache-control', 'no-store')
  c.header('x-robots-tag', 'noindex')
  if (c.req.path === '/robots.txt') return c.text('User-agent: *\nDisallow: /\n')
  const seg = c.req.path.split('/')[1]
  const lang: Lang = isLang(seg) ? seg : preferredLang(c)
  return c.html(<ComingSoon lang={lang} settings={settings} />)
})

app.route('/admin', admin)

/* Myndir sem hafa verið samþykktar til birtingar (forskeyti public/) */
app.get('/media/*', async (c) => {
  const key = decodeURIComponent(c.req.path.slice('/media/'.length))
  if (!key.startsWith('public/')) return c.notFound()
  const obj = await c.env.MEDIA.get(key)
  if (!obj) return c.notFound()
  const headers = new Headers()
  obj.writeHttpMetadata(headers)
  headers.set('etag', obj.httpEtag)
  headers.set('cache-control', 'public, max-age=31536000, immutable')
  return new Response(obj.body, { headers })
})

app.get('/', (c) => {
  c.header('cache-control', 'no-store')
  return c.redirect(`/${preferredLang(c)}`, 302)
})

app.get('/robots.txt', (c) => c.text(`User-agent: *\nDisallow: /admin\nSitemap: ${c.env.SITE_URL}/sitemap.xml\n`))

app.get('/sitemap.xml', async (c) => {
  const [places, stories] = await c.env.DB.batch([
    c.env.DB.prepare(`SELECT slug, updated_at FROM places WHERE status='published'`),
    c.env.DB.prepare(`SELECT slug, updated_at FROM stories WHERE status='published'`),
  ])
  const paths = ['', '/places', '/stories', '/destinations', '/submit', '/business', '/about']
    .concat((places.results as { slug: string }[]).map((p) => `/places/${p.slug}`))
    .concat((stories.results as { slug: string }[]).map((s) => `/stories/${s.slug}`))
  const urls = paths
    .flatMap((p) => ['is', 'en'].map((l) => `<url><loc>${c.env.SITE_URL}/${l}${p}</loc></url>`))
    .join('')
  return c.body(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls}</urlset>`, 200, {
    'content-type': 'application/xml',
  })
})

/* ---------- Tungumálaleiðir ---------- */

const site = new Hono<Env>()

site.use('*', async (c, next) => {
  const lang = c.req.param('lang')
  if (!isLang(lang)) return c.notFound()
  c.set('lang', lang)
  await next()
})

const page = async (
  c: any,
  path: string,
  node: any,
  opts: { title?: string; description?: string; current?: any; settings?: Settings } = {},
) => {
  const settings = opts.settings ?? (await getSettings(c.env.DB))
  return c.html(
    <Layout lang={c.get('lang')} path={path} siteUrl={c.env.SITE_URL} {...opts} settings={settings} preview={c.get('preview')}>
      {node}
    </Layout>,
  )
}

site.get('/', async (c) => {
  const lang = c.get('lang')
  const [ref, stories, counts, destinations, settings] = await Promise.all([
    loadReference(c.env.DB),
    listStories(c.env.DB, false, 9),
    c.env.DB.prepare(`SELECT category_slug, COUNT(*) AS n FROM places WHERE status='published' GROUP BY category_slug`).all<{
      category_slug: string
      n: number
    }>(),
    listDestinations(c.env.DB),
    getSettings(c.env.DB),
  ])
  const countMap = Object.fromEntries(counts.results.map((r) => [r.category_slug, r.n]))
  return page(
    c,
    '',
    <HomePage lang={lang} refs={ref} stories={stories} counts={countMap} destinations={destinations} settings={settings} />,
    { current: 'home', settings },
  )
})

site.get('/places', async (c) => {
  const lang = c.get('lang')
  const ref = await loadReference(c.env.DB)
  const sq = parseSearch(new URL(c.req.url), ref.features)
  const results = await searchPlaces(c.env.DB, sq, ref.features)
  const values = await getPlaceFeatures(
    c.env.DB,
    results.map((r) => r.id),
  )
  const qs = new URL(c.req.url).search
  return page(c, '/places' + qs, <SearchPage lang={lang} refs={ref} sq={sq} results={results} values={values} />, {
    title: dict(lang).search.title,
    current: 'search',
  })
})

site.get('/places/:slug', async (c) => {
  const lang = c.get('lang')
  const place = await getPlace(c.env.DB, c.req.param('slug'))
  if (!place) return c.notFound()
  const [ref, values, photos] = await Promise.all([
    loadReference(c.env.DB),
    getPlaceFeatures(c.env.DB, [place.id]),
    getPhotos(c.env.DB, 'place_id', place.id),
  ])
  const desc = tr(place.description_json, lang)
  return page(c, `/places/${place.slug}`, <PlacePage lang={lang} refs={ref} place={place} values={values} photos={photos} />, {
    title: place.name,
    description: desc.slice(0, 160) || undefined,
    current: 'search',
  })
})

site.get('/stories', async (c) => {
  const lang = c.get('lang')
  const code = (c.req.query('country') || '').toUpperCase()
  const country = code
    ? await c.env.DB.prepare('SELECT code, name_json FROM countries WHERE code = ?').bind(code).first<{ code: string; name_json: string }>()
    : null
  const stories = await listStories(c.env.DB, false, 100, country?.code)
  const countryName = country ? tr(country.name_json, lang) : undefined
  return page(
    c,
    '/stories' + (country ? `?country=${country.code}` : ''),
    <StoriesPage lang={lang} stories={stories} countryName={countryName} />,
    {
      title: countryName ? `${dict(lang).stories.filteredBy} ${countryName}` : dict(lang).stories.title,
      current: 'stories',
    },
  )
})

site.get('/destinations', async (c) => {
  const lang = c.get('lang')
  const destinations = await listDestinations(c.env.DB)
  return page(c, '/destinations', <DestinationsPage lang={lang} destinations={destinations} />, {
    title: dict(lang).destinations.title,
    current: 'destinations',
  })
})

site.get('/stories/:slug', async (c) => {
  const lang = c.get('lang')
  const story = await getStory(c.env.DB, c.req.param('slug'))
  if (!story) return c.notFound()
  const photos = await getPhotos(c.env.DB, 'story_id', story.id)
  return page(c, `/stories/${story.slug}`, <StoryPage lang={lang} story={story} photos={photos} />, {
    title: tr(story.title_json, lang),
    description: tr(story.excerpt_json, lang) || undefined,
    current: 'stories',
  })
})

site.get('/business', (c) => {
  const lang = c.get('lang')
  return page(c, '/business', <BusinessPage lang={lang} />, { title: dict(lang).business.title, current: 'business' })
})

for (const slug of ['about', 'privacy', 'accessibility'] as const) {
  site.get(`/${slug}`, async (c) => {
    const lang = c.get('lang')
    const p = await getPage(c.env.DB, slug)
    if (!p) return c.notFound()
    return page(c, `/${slug}`, <StaticPage lang={lang} page={p} />, {
      title: tr(p.title_json, lang),
      current: slug === 'about' ? 'about' : undefined,
    })
  })
}

/* ---------- Innsendingar ---------- */

const emptyValues = (kind = 'info', place = ''): SubmitValues => ({
  kind: (SUBMISSION_KINDS as readonly string[]).includes(kind) ? kind : 'info',
  place_name: place,
  city: '',
  country: '',
  message: '',
  name: '',
  email: '',
  organisation: '',
  consent: false,
})

site.get('/submit', (c) => {
  const lang = c.get('lang')
  const values = emptyValues(c.req.query('kind'), c.req.query('place')?.slice(0, 200) ?? '')
  return page(c, '/submit', <SubmitPage lang={lang} values={values} />, { title: dict(lang).submit.title, current: 'submit' })
})

const MAX_PHOTOS = 5
const MAX_PHOTO_BYTES = 10 * 1024 * 1024
const PHOTO_TYPES: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/heic': 'heic',
  'image/heif': 'heif',
}

site.post('/submit', async (c) => {
  const lang = c.get('lang')
  const t = dict(lang)
  const form = await c.req.formData()
  const str = (k: string, max = 500) => String(form.get(k) ?? '').trim().slice(0, max)

  // Ruslpóstgildra: svara eins og allt hafi gengið
  if (str('website')) return c.redirect(`/${lang}/submit/thanks`, 303)

  const values: SubmitValues = {
    ...emptyValues(str('kind', 20)),
    place_name: str('place_name', 200),
    city: str('city', 100),
    country: str('country', 100),
    message: str('message', 10000),
    name: str('name', 200),
    email: str('email', 200),
    organisation: str('organisation', 200),
    consent: form.get('consent') === '1',
  }
  const files = form.getAll('photos').filter((f): f is File => f instanceof File && f.size > 0)

  const errors: Record<string, string> = {}
  if (values.message.length < 3) errors.message = t.submit.errMessage
  if (values.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email)) errors.email = t.submit.errEmail
  if (files.length > MAX_PHOTOS || files.some((f) => f.size > MAX_PHOTO_BYTES || !PHOTO_TYPES[f.type]))
    errors.photos = t.submit.errPhotos
  if (!values.consent) errors.consent = t.submit.errConsent

  if (Object.keys(errors).length) {
    c.status(400)
    return page(c, '/submit', <SubmitPage lang={lang} values={values} errors={errors} />, {
      title: `${t.submit.errorTitle} ${t.submit.title}`,
      current: 'submit',
    })
  }

  const month = new Date().toISOString().slice(0, 7)
  const keys: string[] = []
  for (const f of files) {
    const key = `submissions/${month}/${crypto.randomUUID()}.${PHOTO_TYPES[f.type]}`
    await c.env.MEDIA.put(key, f.stream(), { httpMetadata: { contentType: f.type } })
    keys.push(key)
  }

  const res = await c.env.DB.prepare(
    `INSERT INTO submissions (kind, name, email, organisation, place_name, city, country, message, photo_keys_json, lang, consent)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`,
  )
    .bind(
      values.kind,
      values.name || null,
      values.email || null,
      values.organisation || null,
      values.place_name || null,
      values.city || null,
      values.country || null,
      values.message,
      JSON.stringify(keys),
      lang,
    )
    .run()

  c.executionCtx.waitUntil(
    notifyNewSubmission(c.env, {
      id: Number(res.meta.last_row_id),
      kind: values.kind,
      place: values.place_name,
      city: values.city,
      photos: keys.length,
    }).catch((e) => console.error('mail failed', e)),
  )

  return c.redirect(`/${lang}/submit/thanks`, 303)
})

site.get('/submit/thanks', (c) => {
  const lang = c.get('lang')
  return page(c, '/submit/thanks', <ThanksPage lang={lang} />, { title: dict(lang).submit.thanksTitle, current: 'submit' })
})

app.route('/:lang', site)

app.notFound((c) => {
  const seg = c.req.path.split('/')[1]
  const lang: Lang = isLang(seg) ? seg : DEFAULT_LANG
  c.status(404)
  return getSettings(c.env.DB).then((settings) => c.html(
    <Layout lang={lang} path="" siteUrl={c.env.SITE_URL} title="404" settings={settings}>
      <NotFound lang={lang} />
    </Layout>,
  ))
})

app.onError((err, c) => {
  // Til dæmis 403 frá CSRF-vörn: skila réttum stöðukóða en ekki 500
  if (err instanceof HTTPException) return err.getResponse()
  console.error(err)
  return c.text('Villa kom upp / An error occurred', 500)
})

export default app
