import { raw } from 'hono/html'
import { dict, formatDate, tr, trLang, type Lang } from '../i18n'
import type { Destination, Reference, SearchQuery, Settings, StoryRow } from '../db'
import type { Category, Feature, Page, Photo, PlaceFeature, PlaceRow, Story } from '../types'
import { formatValue, isStale, photoUrl, renderMarkdown } from '../util'
import { SocialLinks, href } from './layout'

/* ---------- Sameiginlegir hlutar ---------- */

function CitySelect({ lang, refs, value, id }: { lang: Lang; refs: Reference; value?: string; id: string }) {
  const t = dict(lang)
  return (
    <select id={id} name="city">
      <option value="">{t.search.any}</option>
      {refs.countries.map((co) => {
        const cities = refs.cities.filter((c) => c.country_code === co.code)
        if (!cities.length) return null
        return (
          <optgroup label={tr(co.name_json, lang)}>
            {cities.map((c) => (
              <option value={c.slug} selected={value === c.slug}>
                {tr(c.name_json, lang)}
              </option>
            ))}
          </optgroup>
        )
      })}
    </select>
  )
}

function CountrySelect({ lang, refs, value, id }: { lang: Lang; refs: Reference; value?: string; id: string }) {
  const t = dict(lang)
  return (
    <select id={id} name="country">
      <option value="">{t.search.any}</option>
      {refs.countries.map((co) => (
        <option value={co.code} selected={value === co.code}>
          {tr(co.name_json, lang)}
        </option>
      ))}
    </select>
  )
}

function CategorySelect({ lang, cats, value, id }: { lang: Lang; cats: Category[]; value?: string; id: string }) {
  const t = dict(lang)
  return (
    <select id={id} name="category">
      <option value="">{t.search.any}</option>
      {cats.map((c) => (
        <option value={c.slug} selected={value === c.slug}>
          {tr(c.name_json, lang)}
        </option>
      ))}
    </select>
  )
}

export function PlaceCard({
  lang,
  place,
  features,
  values,
  headingLevel = 3,
}: {
  lang: Lang
  place: PlaceRow
  features: Feature[]
  values: PlaceFeature[]
  headingLevel?: 2 | 3
}) {
  const t = dict(lang)
  const mine = values.filter((v) => v.place_id === place.id)
  const facts = features
    .filter((f) => f.filter === 'bool')
    .filter((f) => mine.some((v) => v.feature_key === f.key && v.value === '1'))
    .slice(0, 5)
  const door = mine.find((v) => v.feature_key === 'entrance_door_width')
  const H = headingLevel === 2 ? 'h2' : 'h3'
  const desc = tr(place.description_json, lang)
  return (
    <article class="card place-card">
      {place.cover_key && <img src={photoUrl(place.cover_key)} alt="" loading="lazy" class="card-img" />}
      <div class="card-body">
        <H class="card-title">
          <a href={href(lang, `/places/${place.slug}`)}>{place.name}</a>
        </H>
        <p class="card-meta">
          {tr(place.category_name_json, lang)} · {tr(place.city_name_json, lang)}, {tr(place.country_name_json, lang)}
        </p>
        {desc && (
          <p class="card-desc" lang={trLang(place.description_json, lang)}>
            {desc.length > 160 ? desc.slice(0, 157) + '…' : desc}
          </p>
        )}
        {(facts.length > 0 || door) && (
          <ul class="facts">
            {facts.map((f) => (
              <li>
                <span class="check" aria-hidden="true">
                  ✓
                </span>{' '}
                {tr(f.label_json, lang)}
              </li>
            ))}
            {door && (
              <li>
                {tr(features.find((f) => f.key === 'entrance_door_width')?.label_json, lang)}:{' '}
                {formatValue(door.value, 'cm', lang)}
              </li>
            )}
          </ul>
        )}
        <p class="card-verified">
          {place.verified_at ? `${t.search.verified}: ${formatDate(place.verified_at, lang)}` : t.place.notVerified}
        </p>
      </div>
    </article>
  )
}

/* ---------- Forsíða ---------- */

function storyPlace(story: StoryRow, lang: Lang) {
  return [tr(story.city_name_json, lang), tr(story.country_name_json, lang)].filter(Boolean).join(', ')
}

/** Mynd af Björk, eða skreyting með upphafsstaf ef engin mynd er komin. */
function Portrait({ settings, lang, size = 'large' }: { settings: Settings; lang: Lang; size?: 'large' | 'small' }) {
  if (settings.portrait_key)
    return (
      <img
        class={`portrait portrait-${size}`}
        src={photoUrl(settings.portrait_key)}
        alt={tr(settings.portrait_alt_json, lang)}
        width={size === 'large' ? 480 : 160}
        height={size === 'large' ? 560 : 160}
      />
    )
  return (
    <div class={`portrait portrait-${size} portrait-placeholder`} aria-hidden="true">
      <span>B</span>
    </div>
  )
}

export function HomePage({
  lang,
  refs: ref,
  stories,
  counts,
  destinations,
  settings,
}: {
  lang: Lang
  refs: Reference
  stories: StoryRow[]
  counts: Record<string, number>
  destinations: Destination[]
  settings: Settings
}) {
  const t = dict(lang)
  const featured = stories.filter((s) => s.cover_key).slice(0, 3)
  const featuredIds = new Set(featured.map((s) => s.id))
  const latest = stories.filter((s) => !featuredIds.has(s.id)).slice(0, 6)
  const bio = tr(settings.bio_json, lang)
  return (
    <>
      <section class="intro" aria-labelledby="intro-h">
        <div class="container intro-inner">
          <div class="intro-text">
            <p class="kicker">{t.home.welcome}</p>
            <h1 id="intro-h" lang={trLang(settings.hero_title_json, lang)}>
              {tr(settings.hero_title_json, lang) || t.home.heroTitle}
            </h1>
            <p class="intro-lead" lang={trLang(settings.hero_text_json, lang)}>
              {tr(settings.hero_text_json, lang) || t.home.heroText}
            </p>
            <p class="actions">
              <a class="btn btn-primary btn-lg" href={href(lang, '/stories')}>
                {t.home.readStories}
              </a>
              <a class="btn btn-outline btn-lg" href={href(lang, '/places')}>
                {t.home.searchCta}
              </a>
            </p>
          </div>
          <div class="intro-photo">
            <Portrait settings={settings} lang={lang} />
          </div>
        </div>
      </section>

      {featured.length > 0 && (
        <section class="featured" aria-labelledby="featured-h">
          <h2 id="featured-h" class="visually-hidden">
            {t.home.featuredLabel}
          </h2>
          <ul class={`featured-grid featured-${featured.length}`}>
            {featured.map((st) => (
              <li>
                <article class="featured-item">
                  <img src={photoUrl(st.cover_key!)} alt="" class="featured-img" />
                  <div class="featured-overlay">
                    {storyPlace(st, lang) && <p class="kicker kicker-light">{storyPlace(st, lang)}</p>}
                    <h3 class="featured-title" lang={trLang(st.title_json, lang)}>
                      <a href={href(lang, `/stories/${st.slug}`)}>{tr(st.title_json, lang)}</a>
                    </h3>
                  </div>
                </article>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div class="container section home-columns">
        <section aria-labelledby="stories-h" class="home-main">
          <h2 id="stories-h" class="section-title">
            <span>{t.home.latestStoriesTitle}</span>
          </h2>
          {stories.length === 0 ? (
            <div class="empty-stories">
              <p>{t.home.noStoriesYet}</p>
              <a class="btn btn-primary" href={href(lang, '/places')}>
                {t.home.searchCta}
              </a>
            </div>
          ) : (
            <>
              {latest.length > 0 && (
                <ul class="story-grid">
                  {latest.map((st) => (
                    <li>
                      <StoryCard lang={lang} story={st} />
                    </li>
                  ))}
                </ul>
              )}
              <p class="more-link">
                <a class="btn btn-outline" href={href(lang, '/stories')}>
                  {t.home.allStories} →
                </a>
              </p>
            </>
          )}
        </section>

        <aside class="home-aside">
          <div class="aside-box about-box">
            <h2 id="about-h" class="aside-title">
              {t.home.aboutTitle}
            </h2>
            <Portrait settings={settings} lang={lang} size="small" />
            {bio && <p lang={trLang(settings.bio_json, lang)}>{bio}</p>}
            <a href={href(lang, '/about')}>{t.home.aboutLink} →</a>
            <SocialLinks settings={settings} />
          </div>
          <div class="aside-box">
            <h2 id="find-h" class="aside-title">
              {t.home.findPlacesTitle}
            </h2>
            <form class="aside-search stack" action={href(lang, '/places')} method="get" role="search" aria-labelledby="find-h">
              <div class="field">
                <label for="hs-country">{t.search.country}</label>
                <CountrySelect lang={lang} refs={ref} id="hs-country" />
              </div>
              <div class="field">
                <label for="hs-cat">{t.search.category}</label>
                <CategorySelect lang={lang} cats={ref.categories} id="hs-cat" />
              </div>
              <button type="submit" class="btn btn-primary">
                {t.home.searchCta}
              </button>
            </form>
          </div>
        </aside>
      </div>

      {destinations.length > 0 && (
        <section class="band section" aria-labelledby="dest-h">
          <div class="container">
            <h2 id="dest-h" class="section-title">
              <span>{t.home.destinationsTitle}</span>
            </h2>
            <ul class="chip-list">
              {destinations.map((d) => (
                <li>
                  <a class="chip" href={href(lang, `/destinations#${d.code.toLowerCase()}`)}>
                    {tr(d.name_json, lang)}
                    <span class="chip-count">{d.stories + d.places}</span>
                  </a>
                </li>
              ))}
            </ul>
            <p class="more-link">
              <a href={href(lang, '/destinations')}>{t.home.allDestinations} →</a>
            </p>
          </div>
        </section>
      )}

      <section class="container section" aria-labelledby="cat-h">
        <h2 id="cat-h" class="section-title">
          <span>{t.home.findPlacesTitle}</span>
        </h2>
        <p class="section-lead">{t.home.findPlacesText}</p>
        <ul class="category-grid">
          {ref.categories.map((c) => (
            <li>
              <a class="category-tile" href={href(lang, `/places?category=${c.slug}`)}>
                <span class="category-name">{tr(c.name_json, lang)}</span>
                <span class="category-count">{counts[c.slug] ?? 0}</span>
              </a>
            </li>
          ))}
        </ul>
      </section>

      <section class="mission" aria-labelledby="mission-h">
        <div class="container mission-inner">
          <h2 id="mission-h">{t.home.contributeTitle}</h2>
          <p>{t.home.missionText}</p>
          <p class="actions">
            <a class="btn btn-accent btn-lg" href={href(lang, '/submit')}>
              {t.nav.submit}
            </a>
            <a class="btn btn-ghost btn-lg" href={href(lang, '/business')}>
              {t.nav.business}
            </a>
          </p>
        </div>
      </section>
    </>
  )
}

/* ---------- Leit ---------- */

export function SearchPage({
  lang,
  refs: ref,
  sq,
  results,
  values,
}: {
  lang: Lang
  refs: Reference
  sq: SearchQuery
  results: PlaceRow[]
  values: PlaceFeature[]
}) {
  const t = dict(lang)
  const boolFeatures = ref.features.filter((f) => f.filter === 'bool')
  const numFeatures = ref.features.filter((f) => f.filter === 'min' || f.filter === 'max')
  return (
    <div class="container section">
      <h1>{t.search.title}</h1>
      <p class="jump-results">
        <a href="#results-h">{t.search.jumpToResults(results.length)}</a>
      </p>
      <div class="search-layout">
        <form class="filters" action={href(lang, '/places')} method="get" role="search" aria-labelledby="filters-h">
          <h2 id="filters-h" class="h3">
            {t.search.filtersTitle}
          </h2>
          <div class="field">
            <label for="s-q">{t.search.q}</label>
            <input id="s-q" name="q" type="search" value={sq.q ?? ''} />
          </div>
          <div class="field">
            <label for="s-country">{t.search.country}</label>
            <CountrySelect lang={lang} refs={ref} value={sq.country} id="s-country" />
          </div>
          <div class="field">
            <label for="s-city">{t.search.city}</label>
            <CitySelect lang={lang} refs={ref} value={sq.city} id="s-city" />
          </div>
          <div class="field">
            <label for="s-cat">{t.search.category}</label>
            <CategorySelect lang={lang} cats={ref.categories} value={sq.category} id="s-cat" />
          </div>
          {ref.groups.map((g) => {
            const fs = boolFeatures.filter((f) => f.group_key === g.key)
            if (!fs.length) return null
            return (
              <fieldset class="checks">
                <legend>{tr(g.label_json, lang)}</legend>
                {fs.map((f) => (
                  <div class="check-row">
                    <input
                      type="checkbox"
                      id={`f-${f.key}`}
                      name="f"
                      value={f.key}
                      checked={sq.boolFeatures.includes(f.key)}
                    />
                    <label for={`f-${f.key}`}>{tr(f.label_json, lang)}</label>
                  </div>
                ))}
              </fieldset>
            )
          })}
          <fieldset>
            <legend>{t.search.numericTitle}</legend>
            {numFeatures.map((f) => (
              <div class="field">
                <label for={`n-${f.key}`}>
                  {tr(f.label_json, lang)}, {f.filter === 'min' ? t.search.min : t.search.max}
                  {f.unit && f.unit !== 'stk' ? ` (${f.unit})` : ''}
                </label>
                <input
                  id={`n-${f.key}`}
                  name={`n_${f.key}`}
                  type="number"
                  inputmode="numeric"
                  min="0"
                  value={sq.numeric[f.key] !== undefined ? String(sq.numeric[f.key]) : ''}
                />
              </div>
            ))}
          </fieldset>
          <div class="actions">
            <button type="submit" class="btn btn-primary">
              {t.search.submit}
            </button>
            <a href={href(lang, '/places')} class="btn btn-link">
              {t.search.reset}
            </a>
          </div>
        </form>
        <section class="results" aria-labelledby="results-h">
          <h2 id="results-h" class="h3" tabindex={-1}>
            {t.search.results(results.length)}
          </h2>
          {results.length === 0 ? (
            <p class="empty">
              {t.search.none} <a href={href(lang, '/submit?kind=tip')}>{t.nav.submit}</a>
            </p>
          ) : (
            <ul class="result-list">
              {results.map((p) => (
                <li>
                  <PlaceCard lang={lang} place={p} features={ref.features} values={values} />
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  )
}

/* ---------- Staður ---------- */

export function PlacePage({
  lang,
  refs: ref,
  place,
  values,
  photos,
}: {
  lang: Lang
  refs: Reference
  place: PlaceRow
  values: PlaceFeature[]
  photos: Photo[]
}) {
  const t = dict(lang)
  const desc = tr(place.description_json, lang)
  const price = tr(place.price_json, lang)
  const verifiedNote = tr(place.verified_note_json, lang)
  const stale = isStale(place.verified_at)
  return (
    <div class="container section place">
      <p class="breadcrumb">
        <a href={href(lang, '/places')}>← {t.place.back}</a>
      </p>
      <h1>{place.name}</h1>
      <p class="place-meta">
        <a href={href(lang, `/places?category=${place.category_slug}`)}>{tr(place.category_name_json, lang)}</a> ·{' '}
        <a href={href(lang, `/places?city=${place.city_slug}`)}>{tr(place.city_name_json, lang)}</a>,{' '}
        {tr(place.country_name_json, lang)}
      </p>

      <div class={`verified-box${stale ? ' stale' : ''}`}>
        {place.verified_at ? (
          <p>
            <strong>{t.place.verifiedAt}:</strong> {formatDate(place.verified_at, lang)}
            {verifiedNote && ` (${verifiedNote})`}
          </p>
        ) : (
          <p>
            <strong>{t.place.notVerified}</strong>
          </p>
        )}
        {stale && place.verified_at && <p>{t.place.oldWarning}</p>}
      </div>

      {desc && (
        <div class="prose" lang={trLang(place.description_json, lang)}>
          {raw(renderMarkdown(desc))}
        </div>
      )}

      <div class="place-grid">
        <section aria-labelledby="acc-h" class="accessibility">
          <h2 id="acc-h">{t.place.accessibility}</h2>
          {ref.groups.map((g) => {
            const rows = ref.features
              .filter((f) => f.group_key === g.key)
              .map((f) => ({ f, v: values.find((v) => v.feature_key === f.key) }))
              .filter((r) => r.v)
            if (!rows.length) return null
            return (
              <section class="feature-group" aria-labelledby={`g-${g.key}`}>
                <h3 id={`g-${g.key}`}>{tr(g.label_json, lang)}</h3>
                <dl>
                  {rows.map(({ f, v }) => {
                    const note = tr(v!.note_json, lang)
                    let val: string
                    let cls = ''
                    if (f.type === 'bool') {
                      val = v!.value === '1' ? t.place.yes : t.place.no
                      cls = v!.value === '1' ? 'yes' : 'no'
                    } else if (f.type === 'number') val = formatValue(v!.value, f.unit, lang)
                    else val = tr(v!.value, lang)
                    return (
                      <div class="feature-row">
                        <dt>{tr(f.label_json, lang)}</dt>
                        <dd class={cls}>
                          {cls && (
                            <span aria-hidden="true" class="mark">
                              {cls === 'yes' ? '✓' : '✗'}
                            </span>
                          )}
                          {val}
                          {note && <span class="note"> {note}</span>}
                        </dd>
                      </div>
                    )
                  })}
                </dl>
              </section>
            )
          })}
          <p class="muted">{t.place.unknownNote}</p>
        </section>

        <aside class="place-aside" aria-label={t.place.category}>
          <dl class="contact">
            {place.address && (
              <div>
                <dt>{t.place.address}</dt>
                <dd>{place.address}</dd>
              </div>
            )}
            {price && (
              <div>
                <dt>{t.place.price}</dt>
                <dd lang={trLang(place.price_json, lang)}>{price}</dd>
              </div>
            )}
            {place.website && (
              <div>
                <dt>{t.place.website}</dt>
                <dd>
                  <a href={place.website} rel="noopener">
                    {place.website.replace(/^https?:\/\//, '').replace(/\/$/, '')}
                  </a>
                </dd>
              </div>
            )}
            {place.phone && (
              <div>
                <dt>{t.place.phone}</dt>
                <dd>
                  <a href={`tel:${place.phone.replace(/\s/g, '')}`}>{place.phone}</a>
                </dd>
              </div>
            )}
            {place.email && (
              <div>
                <dt>{t.place.email}</dt>
                <dd>
                  <a href={`mailto:${place.email}`}>{place.email}</a>
                </dd>
              </div>
            )}
          </dl>
          <div class="report-box">
            <h2 class="h3">{t.place.reportTitle}</h2>
            <p>{t.place.reportText}</p>
            <a class="btn" href={href(lang, `/submit?kind=correction&place=${encodeURIComponent(place.name)}`)}>
              {t.place.reportCta}
            </a>
          </div>
        </aside>
      </div>

      {photos.length > 0 && (
        <section aria-labelledby="photos-h">
          <h2 id="photos-h">{t.place.photos}</h2>
          <ul class="gallery">
            {photos.map((ph) => (
              <li>
                <figure>
                  <a href={photoUrl(ph.r2_key)}>
                    <img src={photoUrl(ph.r2_key)} alt={tr(ph.alt_json, lang)} loading="lazy" />
                  </a>
                  {tr(ph.alt_json, lang) && <figcaption>{tr(ph.alt_json, lang)}</figcaption>}
                </figure>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}

/* ---------- Ferðasögur ---------- */

export function StoryCard({ lang, story, headingLevel = 3 }: { lang: Lang; story: StoryRow; headingLevel?: 2 | 3 }) {
  const t = dict(lang)
  const H = headingLevel === 2 ? 'h2' : 'h3'
  const where = storyPlace(story, lang)
  return (
    <article class="story-card">
      {story.cover_key ? (
        <img src={photoUrl(story.cover_key)} alt="" loading="lazy" class="story-card-img" />
      ) : (
        <div class="story-card-img story-card-noimg" aria-hidden="true" />
      )}
      <div class="story-card-body">
        {where && <p class="kicker">{where}</p>}
        <H class="story-card-title" lang={trLang(story.title_json, lang)}>
          <a href={href(lang, `/stories/${story.slug}`)}>{tr(story.title_json, lang)}</a>
        </H>
        {story.published_at && (
          <p class="story-card-date">
            <time datetime={story.published_at.slice(0, 10)}>{formatDate(story.published_at, lang)}</time>
          </p>
        )}
        <p lang={trLang(story.excerpt_json, lang)}>{tr(story.excerpt_json, lang)}</p>
        <p class="read-more" aria-hidden="true">
          {t.stories.readMoreShort} →
        </p>
      </div>
    </article>
  )
}

export function StoriesPage({
  lang,
  stories,
  countryName,
}: {
  lang: Lang
  stories: StoryRow[]
  /** Nafn lands ef listinn er síaður eftir landi */
  countryName?: string
}) {
  const t = dict(lang)
  return (
    <>
      <div class="page-head">
        <div class="container">
          <h1>{countryName ? `${t.stories.filteredBy} ${countryName}` : t.stories.title}</h1>
          <p class="lead">{t.stories.intro}</p>
          {countryName && (
            <p>
              <a href={href(lang, '/stories')}>{t.stories.showAll}</a>
            </p>
          )}
        </div>
      </div>
      <div class="container section">
        {stories.length === 0 ? (
          <p class="empty-stories">{t.stories.none}</p>
        ) : (
          <ul class="story-grid story-grid-wide">
            {stories.map((s) => (
              <li>
                <StoryCard lang={lang} story={s} headingLevel={2} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  )
}

export function DestinationsPage({ lang, destinations }: { lang: Lang; destinations: Destination[] }) {
  const t = dict(lang)
  const d = t.destinations
  return (
    <>
      <div class="page-head">
        <div class="container">
          <h1>{d.title}</h1>
          <p class="lead">{d.intro}</p>
        </div>
      </div>
      <div class="container section">
        {destinations.length === 0 ? (
          <p class="empty-stories">{d.none}</p>
        ) : (
          <ul class="destination-grid">
            {destinations.map((co) => (
              <li id={co.code.toLowerCase()} class="destination">
                <h2>{tr(co.name_json, lang)}</h2>
                <p class="destination-counts">
                  {co.stories > 0 && <a href={href(lang, `/stories?country=${co.code}`)}>{d.stories(co.stories)}</a>}
                  {co.stories > 0 && co.places > 0 && ' · '}
                  {co.places > 0 && <a href={href(lang, `/places?country=${co.code}`)}>{d.places(co.places)}</a>}
                </p>
                <ul class="destination-cities">
                  {co.cities.map((ci) => (
                    <li>
                      {ci.places > 0 ? (
                        <a href={href(lang, `/places?city=${ci.slug}`)}>{tr(ci.name_json, lang)}</a>
                      ) : (
                        tr(ci.name_json, lang)
                      )}
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  )
}

export function StoryPage({ lang, story, photos }: { lang: Lang; story: Story; photos: Photo[] }) {
  const t = dict(lang)
  return (
    <article class="container section story narrow">
      <p class="breadcrumb">
        <a href={href(lang, '/stories')}>← {t.stories.title}</a>
      </p>
      <h1 lang={trLang(story.title_json, lang)}>{tr(story.title_json, lang)}</h1>
      {story.published_at && (
        <p class="muted">
          {t.stories.published}: {formatDate(story.published_at, lang)}
        </p>
      )}
      {photos[0] && (
        <figure class="story-cover">
          <img src={photoUrl(photos[0].r2_key)} alt={tr(photos[0].alt_json, lang)} />
        </figure>
      )}
      <div class="prose" lang={trLang(story.body_json, lang)}>
        {raw(renderMarkdown(tr(story.body_json, lang)))}
      </div>
      {photos.length > 1 && (
        <ul class="gallery">
          {photos.slice(1).map((ph) => (
            <li>
              <figure>
                <img src={photoUrl(ph.r2_key)} alt={tr(ph.alt_json, lang)} loading="lazy" />
                {tr(ph.alt_json, lang) && <figcaption>{tr(ph.alt_json, lang)}</figcaption>}
              </figure>
            </li>
          ))}
        </ul>
      )}
    </article>
  )
}

/* ---------- Fastar síður ---------- */

export function StaticPage({ lang, page }: { lang: Lang; page: Page }) {
  return (
    <article class="container section narrow">
      <h1 lang={trLang(page.title_json, lang)}>{tr(page.title_json, lang)}</h1>
      <div class="prose" lang={trLang(page.body_json, lang)}>
        {raw(renderMarkdown(tr(page.body_json, lang)))}
      </div>
    </article>
  )
}

export function BusinessPage({ lang }: { lang: Lang }) {
  const t = dict(lang)
  return (
    <div class="container section narrow">
      <h1>{t.business.title}</h1>
      <p class="lead">{t.business.intro}</p>
      <div class="two-col">
        <section class="card card-body">
          <h2 class="h3">{t.business.listTitle}</h2>
          <p>{t.business.listText}</p>
          <a class="btn btn-primary" href={href(lang, '/submit?kind=business')}>
            {t.business.cta}
          </a>
        </section>
        <section class="card card-body">
          <h2 class="h3">{t.business.auditTitle}</h2>
          <p>{t.business.auditText}</p>
          <a class="btn btn-primary" href={href(lang, '/submit?kind=business')}>
            {t.business.cta}
          </a>
        </section>
      </div>
    </div>
  )
}

export function NotFound({ lang }: { lang: Lang }) {
  const t = dict(lang)
  return (
    <div class="container section narrow">
      <h1>404</h1>
      <p>{t.notFound}</p>
      <p>
        <a href={href(lang)}>{t.nav.home}</a>
      </p>
    </div>
  )
}
