import type { Child } from 'hono/jsx'
import { LANGS, LANG_NAMES, formatDate, tr } from '../i18n'
import type { Reference, Settings } from '../db'
import type { City, Country, Page, Photo, PlaceFeature, PlaceRow, Story, Submission } from '../types'
import { photoUrl } from '../util'

// Stjórnborðið er á íslensku. Allir þýddir reitir birtast fyrir hvert tungumál í LANGS.

const KIND_LABEL: Record<string, string> = {
  info: 'Upplýsingar um stað',
  story: 'Reynslusaga',
  tip: 'Ábending um stað',
  correction: 'Leiðrétting',
  business: 'Beiðni frá fyrirtæki',
}
const STATUS_LABEL: Record<string, string> = {
  draft: 'Drög',
  published: 'Birt',
  new: 'Ný',
  done: 'Afgreidd',
  archived: 'Í geymslu',
}

const j = (json: string | null | undefined, lang: string) => {
  try {
    return (JSON.parse(json || '{}') as Record<string, string>)[lang] ?? ''
  } catch {
    return ''
  }
}

export function AdminLayout({ title, children, flash }: { title: string; children: Child; flash?: string }) {
  return (
    <html lang="is">
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="robots" content="noindex" />
        <title>{title} | Stjórnborð Heims Bjarkar</title>
        <link rel="stylesheet" href="/styles.css" />
        <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
      </head>
      <body class="admin">
        <a class="skip-link" href="#main">
          Fara beint í efni
        </a>
        <header class="site-header">
          <div class="container header-inner">
            <a class="brand" href="/admin">
              <img src="/favicon.svg" alt="" width="36" height="36" />
              <span>Stjórnborð</span>
            </a>
            <nav aria-label="Stjórnborð">
              <ul class="admin-nav">
                <li>
                  <a href="/admin/submissions">Innsendingar</a>
                </li>
                <li>
                  <a href="/admin/places">Staðir</a>
                </li>
                <li>
                  <a href="/admin/stories">Ferðasögur</a>
                </li>
                <li>
                  <a href="/admin/locations">Lönd og borgir</a>
                </li>
                <li>
                  <a href="/admin/pages">Síður</a>
                </li>
                <li>
                  <a href="/admin/settings">Forsíða og Björk</a>
                </li>
                <li>
                  <a href="/is" target="_blank" rel="noopener">
                    Skoða vefinn
                  </a>
                </li>
                <li>
                  <form method="post" action="/admin/logout">
                    <button class="btn-link" type="submit">
                      Skrá út
                    </button>
                  </form>
                </li>
              </ul>
            </nav>
          </div>
        </header>
        <main id="main" tabindex={-1} class="container section">
          {flash && (
            <div class="success-box" role="status">
              <p>{flash}</p>
            </div>
          )}
          {children}
        </main>
      </body>
    </html>
  )
}

export function LoginPage({ error, blocked }: { error?: boolean; blocked?: boolean }) {
  return (
    <html lang="is">
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="robots" content="noindex" />
        <title>Innskráning | Stjórnborð Heims Bjarkar</title>
        <link rel="stylesheet" href="/styles.css" />
      </head>
      <body class="admin">
        <main id="main" class="container section narrow">
          <h1>Innskráning í stjórnborð</h1>
          {error && (
            <div class="error-summary" role="alert">
              <p>Rangt lykilorð. Reyndu aftur. Eftir 5 rangar tilraunir er lokað á innskráningu í 15 mínútur.</p>
            </div>
          )}
          {blocked && (
            <div class="error-summary" role="alert">
              <p>Of margar rangar tilraunir. Innskráning er lokuð í 15 mínútur. Reyndu aftur síðar.</p>
            </div>
          )}
          <form method="post" action="/admin/login" class="stack">
            <div class="field">
              <label for="password">Lykilorð</label>
              <input id="password" name="password" type="password" autocomplete="current-password" required />
            </div>
            <button class="btn btn-primary" type="submit">
              Skrá inn
            </button>
          </form>
        </main>
      </body>
    </html>
  )
}

export function Dashboard({ counts, latest }: { counts: Record<string, number>; latest: Submission[] }) {
  return (
    <>
      <h1>Yfirlit</h1>
      <ul class="stat-grid">
        <li>
          <a href="/admin/submissions">
            <span class="stat-num">{counts.newSubs ?? 0}</span> nýjar innsendingar
          </a>
        </li>
        <li>
          <a href="/admin/places">
            <span class="stat-num">{counts.published ?? 0}</span> birtir staðir
          </a>
        </li>
        <li>
          <a href="/admin/places?status=draft">
            <span class="stat-num">{counts.drafts ?? 0}</span> staðir í drögum
          </a>
        </li>
        <li>
          <a href="/admin/stories">
            <span class="stat-num">{counts.stories ?? 0}</span> ferðasögur
          </a>
        </li>
      </ul>
      <p class="actions">
        <a class="btn btn-primary" href="/admin/places/new">
          Skrá nýjan stað
        </a>
        <a class="btn" href="/admin/stories/new">
          Skrifa ferðasögu
        </a>
      </p>
      <h2>Nýjustu innsendingar</h2>
      <SubmissionTable rows={latest} />
    </>
  )
}

/* ---------- Innsendingar ---------- */

function SubmissionTable({ rows }: { rows: Submission[] }) {
  if (!rows.length) return <p>Engar innsendingar.</p>
  return (
    <table class="table">
      <thead>
        <tr>
          <th scope="col">Dags.</th>
          <th scope="col">Tegund</th>
          <th scope="col">Staður</th>
          <th scope="col">Myndir</th>
          <th scope="col">Staða</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((s) => (
          <tr>
            <td>{formatDate(s.created_at, 'is')}</td>
            <td>
              <a href={`/admin/submissions/${s.id}`}>{KIND_LABEL[s.kind] ?? s.kind}</a>
            </td>
            <td>{[s.place_name, s.city, s.country].filter(Boolean).join(', ') || '–'}</td>
            <td>{JSON.parse(s.photo_keys_json || '[]').length}</td>
            <td>
              <span class={`badge badge-${s.status}`}>{STATUS_LABEL[s.status]}</span>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

export function SubmissionList({ rows, status }: { rows: Submission[]; status: string }) {
  return (
    <>
      <h1>Innsendingar</h1>
      <nav aria-label="Sía eftir stöðu">
        <ul class="tabs">
          {['new', 'done', 'archived'].map((s) => (
            <li>
              <a href={`/admin/submissions?status=${s}`} aria-current={status === s ? 'page' : undefined}>
                {STATUS_LABEL[s]}
              </a>
            </li>
          ))}
        </ul>
      </nav>
      <SubmissionTable rows={rows} />
    </>
  )
}

export function SubmissionDetail({ s, refs: r }: { s: Submission; refs: Reference }) {
  const photos: string[] = JSON.parse(s.photo_keys_json || '[]')
  return (
    <>
      <p class="breadcrumb">
        <a href="/admin/submissions">← Innsendingar</a>
      </p>
      <h1>
        Innsending #{s.id}: {KIND_LABEL[s.kind] ?? s.kind}
      </h1>
      <dl class="contact">
        <div>
          <dt>Móttekin</dt>
          <dd>{formatDate(s.created_at, 'is')}</dd>
        </div>
        <div>
          <dt>Staða</dt>
          <dd>{STATUS_LABEL[s.status]}</dd>
        </div>
        {s.place_name && (
          <div>
            <dt>Staður</dt>
            <dd>{s.place_name}</dd>
          </div>
        )}
        {(s.city || s.country) && (
          <div>
            <dt>Borg, land</dt>
            <dd>{[s.city, s.country].filter(Boolean).join(', ')}</dd>
          </div>
        )}
        {s.organisation && (
          <div>
            <dt>Fyrirtæki</dt>
            <dd>{s.organisation}</dd>
          </div>
        )}
        <div>
          <dt>Sendandi</dt>
          <dd>
            {s.name || 'Nafnlaus'}
            {s.email && (
              <>
                {' '}
                · <a href={`mailto:${s.email}`}>{s.email}</a>
              </>
            )}
          </dd>
        </div>
        <div>
          <dt>Tungumál</dt>
          <dd>{s.lang}</dd>
        </div>
      </dl>
      <h2>Lýsing</h2>
      <div class="message-box">{s.message}</div>

      {photos.length > 0 && (
        <>
          <h2>Myndir ({photos.length})</h2>
          <p class="muted">Myndirnar eru ekki birtar á vefnum nema þú tengir þær við stað.</p>
          <ul class="gallery">
            {photos.map((k, i) => (
              <li>
                <a href={`/admin/media/${k}`}>
                  <img src={`/admin/media/${k}`} alt={`Innsend mynd ${i + 1}`} loading="lazy" />
                </a>
              </li>
            ))}
          </ul>
        </>
      )}

      <section class="card card-body">
        <h2 class="h3">Búa til drög að stað úr innsendingunni</h2>
        <p>Nafn og lýsing eru afrituð og myndirnar tengdar staðnum. Staðurinn birtist ekki fyrr en þú breytir stöðunni í „Birt“.</p>
        <form method="post" action={`/admin/submissions/${s.id}/to-place`} class="stack">
          <div class="field">
            <label for="tp-name">Nafn staðar</label>
            <input id="tp-name" name="name" required value={s.place_name ?? ''} />
          </div>
          <div class="two-col">
            <div class="field">
              <label for="tp-cat">Tegund</label>
              <select id="tp-cat" name="category_slug" required>
                {r.categories.map((c) => (
                  <option value={c.slug}>{tr(c.name_json, 'is')}</option>
                ))}
              </select>
            </div>
            <div class="field">
              <label for="tp-city">Borg</label>
              <CityOptions id="tp-city" countries={r.countries} cities={r.cities} />
              <p class="help">
                Vantar borgina? <a href="/admin/locations">Bættu henni við</a> fyrst.
              </p>
            </div>
          </div>
          <button class="btn btn-primary" type="submit">
            Búa til drög
          </button>
        </form>
      </section>

      <form method="post" action={`/admin/submissions/${s.id}`} class="stack card card-body">
        <div class="field">
          <label for="admin_note">Minnispunktur (aðeins fyrir þig)</label>
          <textarea id="admin_note" name="admin_note" rows={3}>
            {s.admin_note ?? ''}
          </textarea>
        </div>
        <fieldset>
          <legend>Staða</legend>
          {['new', 'done', 'archived'].map((st) => (
            <div class="check-row">
              <input type="radio" id={`st-${st}`} name="status" value={st} checked={s.status === st} />
              <label for={`st-${st}`}>{STATUS_LABEL[st]}</label>
            </div>
          ))}
        </fieldset>
        <div class="actions">
          <button class="btn btn-primary" type="submit">
            Vista
          </button>
        </div>
      </form>
      <form method="post" action={`/admin/submissions/${s.id}/delete`} class="danger-zone">
        <button class="btn btn-danger" type="submit">
          Eyða innsendingu og myndum hennar
        </button>
      </form>
    </>
  )
}

function CityOptions({ id, countries, cities, value }: { id: string; countries: Country[]; cities: City[]; value?: number }) {
  return (
    <select id={id} name="city_id" required>
      {countries.map((co) => {
        const cs = cities.filter((c) => c.country_code === co.code)
        if (!cs.length) return null
        return (
          <optgroup label={tr(co.name_json, 'is')}>
            {cs.map((c) => (
              <option value={String(c.id)} selected={value === c.id}>
                {tr(c.name_json, 'is')}
              </option>
            ))}
          </optgroup>
        )
      })}
    </select>
  )
}

/* ---------- Staðir ---------- */

export function PlaceList({ rows, q, status }: { rows: PlaceRow[]; q: string; status: string }) {
  return (
    <>
      <h1>Staðir</h1>
      <p class="actions">
        <a class="btn btn-primary" href="/admin/places/new">
          Skrá nýjan stað
        </a>
      </p>
      <form method="get" class="inline-form" role="search" aria-label="Leita að stað">
        <div class="field">
          <label for="q">Leita að nafni</label>
          <input id="q" name="q" type="search" value={q} />
        </div>
        <div class="field">
          <label for="status">Staða</label>
          <select id="status" name="status">
            <option value="">Allar</option>
            <option value="draft" selected={status === 'draft'}>
              Drög
            </option>
            <option value="published" selected={status === 'published'}>
              Birt
            </option>
          </select>
        </div>
        <button class="btn" type="submit">
          Leita
        </button>
      </form>
      {rows.length === 0 ? (
        <p>Engir staðir fundust.</p>
      ) : (
        <table class="table">
          <thead>
            <tr>
              <th scope="col">Nafn</th>
              <th scope="col">Tegund</th>
              <th scope="col">Borg</th>
              <th scope="col">Staðfest</th>
              <th scope="col">Staða</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((p) => (
              <tr>
                <td>
                  <a href={`/admin/places/${p.id}`}>{p.name}</a>
                </td>
                <td>{tr(p.category_name_json, 'is')}</td>
                <td>
                  {tr(p.city_name_json, 'is')}, {tr(p.country_name_json, 'is')}
                </td>
                <td>{p.verified_at ? formatDate(p.verified_at, 'is') : '–'}</td>
                <td>
                  <span class={`badge badge-${p.status}`}>{STATUS_LABEL[p.status]}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </>
  )
}

function LangFields({
  name,
  label,
  json,
  textarea,
  rows = 4,
  help,
}: {
  name: string
  label: string
  json: string | null | undefined
  textarea?: boolean
  rows?: number
  help?: string
}) {
  return (
    <fieldset class="lang-fields">
      <legend>{label}</legend>
      {help && <p class="help">{help}</p>}
      {LANGS.map((l) => (
        <div class="field">
          <label for={`${name}_${l}`}>{LANG_NAMES[l]}</label>
          {textarea ? (
            <textarea id={`${name}_${l}`} name={`${name}_${l}`} rows={rows} lang={l}>
              {j(json, l)}
            </textarea>
          ) : (
            <input id={`${name}_${l}`} name={`${name}_${l}`} value={j(json, l)} lang={l} />
          )}
        </div>
      ))}
    </fieldset>
  )
}

export function PlaceForm({
  place,
  refs: r,
  values,
  photos,
  errors = [],
}: {
  place?: PlaceRow
  refs: Reference
  values: PlaceFeature[]
  photos: Photo[]
  errors?: string[]
}) {
  const v = (key: string) => values.find((x) => x.feature_key === key)?.value
  const action = place ? `/admin/places/${place.id}` : '/admin/places/new'
  return (
    <>
      <p class="breadcrumb">
        <a href="/admin/places">← Staðir</a>
      </p>
      <h1>{place ? place.name : 'Nýr staður'}</h1>
      {place?.status === 'published' && (
        <p>
          <a href={`/is/places/${place.slug}`} target="_blank" rel="noopener">
            Skoða á vefnum
          </a>
        </p>
      )}
      {errors.length > 0 && (
        <div class="error-summary" role="alert">
          <ul>
            {errors.map((e) => (
              <li>{e}</li>
            ))}
          </ul>
        </div>
      )}
      <form method="post" action={action} class="stack">
        <section class="card card-body stack">
          <h2 class="h3">Grunnupplýsingar</h2>
          <div class="field">
            <label for="name">Nafn</label>
            <input id="name" name="name" required value={place?.name ?? ''} />
          </div>
          <div class="two-col">
            <div class="field">
              <label for="category_slug">Tegund</label>
              <select id="category_slug" name="category_slug" required>
                {r.categories.map((c) => (
                  <option value={c.slug} selected={place?.category_slug === c.slug}>
                    {tr(c.name_json, 'is')}
                  </option>
                ))}
              </select>
            </div>
            <div class="field">
              <label for="city_id">Borg</label>
              <CityOptions id="city_id" countries={r.countries} cities={r.cities} value={place?.city_id} />
            </div>
          </div>
          <div class="field">
            <label for="address">Heimilisfang</label>
            <input id="address" name="address" value={place?.address ?? ''} />
          </div>
          <div class="two-col">
            <div class="field">
              <label for="website">Vefsíða</label>
              <input id="website" name="website" type="url" value={place?.website ?? ''} placeholder="https://" />
            </div>
            <div class="field">
              <label for="phone">Sími</label>
              <input id="phone" name="phone" type="tel" value={place?.phone ?? ''} />
            </div>
          </div>
          <div class="field">
            <label for="email">Netfang</label>
            <input id="email" name="email" type="email" value={place?.email ?? ''} />
          </div>
          <LangFields name="description" label="Lýsing" json={place?.description_json} textarea rows={5} />
          <LangFields name="price" label="Verðupplýsingar" json={place?.price_json} help="T.d. „Aðgengilegt herbergi frá 1.200 DKK“" />
        </section>

        <section class="card card-body stack">
          <h2 class="h3">Staðfesting</h2>
          <div class="field">
            <label for="verified_at">Síðast staðfest</label>
            <input id="verified_at" name="verified_at" type="date" value={place?.verified_at ?? ''} />
          </div>
          <LangFields
            name="verified_note"
            label="Hvernig var staðfest?"
            json={place?.verified_note_json}
            help="T.d. „Björk heimsótti staðinn“ eða „Upplýsingar frá rekstraraðila“"
          />
        </section>

        <section class="card card-body stack">
          <h2 class="h3">Aðgengi</h2>
          <p class="help">Skildu eftir „Óskráð“ eða tóman reit ef þú veist ekki svarið. Óskráð atriði birtast ekki.</p>
          {r.groups.map((g) => (
            <fieldset class="feature-fieldset">
              <legend>{tr(g.label_json, 'is')}</legend>
              {r.features
                .filter((f) => f.group_key === g.key)
                .map((f) => {
                  const id = `feat_${f.key}`
                  const help = tr(f.help_json, 'is')
                  if (f.type === 'bool') {
                    const cur = v(f.key)
                    return (
                      <fieldset class="bool-field">
                        <legend>{tr(f.label_json, 'is')}</legend>
                        {help && <p class="help">{help}</p>}
                        <div class="radio-inline">
                          {[
                            ['1', 'Já'],
                            ['0', 'Nei'],
                            ['', 'Óskráð'],
                          ].map(([val, lbl]) => (
                            <span>
                              <input
                                type="radio"
                                id={`${id}_${val || 'x'}`}
                                name={id}
                                value={val}
                                checked={(cur ?? '') === val}
                              />
                              <label for={`${id}_${val || 'x'}`}>{lbl}</label>
                            </span>
                          ))}
                        </div>
                      </fieldset>
                    )
                  }
                  if (f.type === 'number') {
                    return (
                      <div class="field field-number">
                        <label for={id}>
                          {tr(f.label_json, 'is')}
                          {f.unit && f.unit !== 'stk' ? ` (${f.unit})` : ''}
                        </label>
                        {help && <p class="help">{help}</p>}
                        <input id={id} name={id} type="number" step="any" min="0" value={v(f.key) ?? ''} />
                      </div>
                    )
                  }
                  return <LangFields name={id} label={tr(f.label_json, 'is')} json={v(f.key)} help={help || undefined} />
                })}
            </fieldset>
          ))}
        </section>

        <section class="card card-body stack">
          <h2 class="h3">Birting</h2>
          <fieldset>
            <legend>Staða</legend>
            <div class="radio-inline">
              <span>
                <input type="radio" id="status_draft" name="status" value="draft" checked={place?.status !== 'published'} />
                <label for="status_draft">Drög (ekki sýnilegt)</label>
              </span>
              <span>
                <input type="radio" id="status_published" name="status" value="published" checked={place?.status === 'published'} />
                <label for="status_published">Birt á vefnum</label>
              </span>
            </div>
          </fieldset>
          <div class="actions">
            <button class="btn btn-primary" type="submit">
              Vista stað
            </button>
          </div>
        </section>
      </form>

      {place && <PhotoManager photos={photos} base={`/admin/places/${place.id}`} />}
      {place && (
        <form method="post" action={`/admin/places/${place.id}/delete`} class="danger-zone">
          <button class="btn btn-danger" type="submit">
            Eyða þessum stað
          </button>
        </form>
      )}
    </>
  )
}

function PhotoManager({ photos, base }: { photos: Photo[]; base: string }) {
  return (
    <section class="card card-body stack" aria-labelledby="photos-h">
      <h2 id="photos-h" class="h3">
        Myndir
      </h2>
      <p class="help">Fyrsta myndin er notuð sem forsíðumynd. Skrifaðu stutta lýsingu á hverri mynd fyrir þau sem sjá hana ekki.</p>
      {photos.length > 0 && (
        <ul class="photo-admin">
          {photos.map((ph, i) => (
            <li>
              <img src={photoUrl(ph.r2_key)} alt="" />
              <form method="post" action={`${base}/photos/${ph.id}`} class="stack">
                <LangFields name="alt" label={`Lýsing á mynd ${i + 1}`} json={ph.alt_json} />
                <div class="field field-number">
                  <label for={`sort-${ph.id}`}>Röð</label>
                  <input id={`sort-${ph.id}`} name="sort" type="number" value={String(ph.sort)} />
                </div>
                <div class="actions">
                  <button class="btn" type="submit" name="action" value="save">
                    Vista lýsingu
                  </button>
                  <button class="btn btn-danger" type="submit" name="action" value="delete">
                    Eyða mynd
                  </button>
                </div>
              </form>
            </li>
          ))}
        </ul>
      )}
      <form method="post" action={`${base}/photos`} enctype="multipart/form-data" class="stack">
        <div class="field">
          <label for="new-photos">Bæta við myndum</label>
          <input id="new-photos" name="photos" type="file" accept="image/*" multiple required />
        </div>
        <div class="actions">
          <button class="btn btn-primary" type="submit">
            Hlaða upp
          </button>
        </div>
      </form>
    </section>
  )
}

/* ---------- Ferðasögur ---------- */

export function StoryList({ rows }: { rows: Story[] }) {
  return (
    <>
      <h1>Ferðasögur</h1>
      <p class="actions">
        <a class="btn btn-primary" href="/admin/stories/new">
          Skrifa nýja ferðasögu
        </a>
      </p>
      {rows.length === 0 ? (
        <p>Engar ferðasögur enn.</p>
      ) : (
        <table class="table">
          <thead>
            <tr>
              <th scope="col">Titill</th>
              <th scope="col">Birt</th>
              <th scope="col">Staða</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((s) => (
              <tr>
                <td>
                  <a href={`/admin/stories/${s.id}`}>{tr(s.title_json, 'is') || '(án titils)'}</a>
                </td>
                <td>{s.published_at ? formatDate(s.published_at, 'is') : '–'}</td>
                <td>
                  <span class={`badge badge-${s.status}`}>{STATUS_LABEL[s.status]}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </>
  )
}

const MD_HELP = 'Einföld snið: ## Millifyrirsögn, **feitletrað**, *skáletrað*, - punktalisti, [tengill](https://...). Auð lína á milli efnisgreina.'

export function StoryForm({ story, photos }: { story?: Story; photos: Photo[] }) {
  return (
    <>
      <p class="breadcrumb">
        <a href="/admin/stories">← Ferðasögur</a>
      </p>
      <h1>{story ? tr(story.title_json, 'is') || 'Ferðasaga' : 'Ný ferðasaga'}</h1>
      {story?.status === 'published' && (
        <p>
          <a href={`/is/stories/${story.slug}`} target="_blank" rel="noopener">
            Skoða á vefnum
          </a>
        </p>
      )}
      <form method="post" action={story ? `/admin/stories/${story.id}` : '/admin/stories/new'} class="stack">
        <section class="card card-body stack">
          <LangFields name="title" label="Titill" json={story?.title_json} />
          <LangFields name="excerpt" label="Stutt kynning" json={story?.excerpt_json} textarea rows={2} />
          <LangFields name="body" label="Sagan" json={story?.body_json} textarea rows={16} help={MD_HELP} />
          <div class="field">
            <label for="published_at">Birtingardagur</label>
            <input id="published_at" name="published_at" type="date" value={story?.published_at ?? ''} />
          </div>
          <fieldset>
            <legend>Staða</legend>
            <div class="radio-inline">
              <span>
                <input type="radio" id="status_draft" name="status" value="draft" checked={story?.status !== 'published'} />
                <label for="status_draft">Drög</label>
              </span>
              <span>
                <input type="radio" id="status_published" name="status" value="published" checked={story?.status === 'published'} />
                <label for="status_published">Birt á vefnum</label>
              </span>
            </div>
          </fieldset>
          <div class="actions">
            <button class="btn btn-primary" type="submit">
              Vista ferðasögu
            </button>
          </div>
        </section>
      </form>
      {story && <PhotoManager photos={photos} base={`/admin/stories/${story.id}`} />}
      {story && (
        <form method="post" action={`/admin/stories/${story.id}/delete`} class="danger-zone">
          <button class="btn btn-danger" type="submit">
            Eyða ferðasögunni
          </button>
        </form>
      )}
    </>
  )
}

/* ---------- Lönd og borgir ---------- */

export function LocationsPage({ countries, cities }: { countries: Country[]; cities: City[] }) {
  return (
    <>
      <h1>Lönd og borgir</h1>
      <div class="two-col">
        <form method="post" action="/admin/locations/country" class="card card-body stack">
          <h2 class="h3">Bæta við landi</h2>
          <div class="field">
            <label for="code">Landskóði (2 stafir)</label>
            <p class="help" id="code-help">
              T.d. DE fyrir Þýskaland, FR fyrir Frakkland
            </p>
            <input id="code" name="code" required maxlength={2} pattern="[A-Za-z]{2}" aria-describedby="code-help" />
          </div>
          <LangFields name="cname" label="Heiti landsins" json="{}" />
          <button class="btn btn-primary" type="submit">
            Bæta við landi
          </button>
        </form>
        <form method="post" action="/admin/locations/city" class="card card-body stack">
          <h2 class="h3">Bæta við borg</h2>
          <div class="field">
            <label for="country_code">Land</label>
            <select id="country_code" name="country_code" required>
              {countries.map((co) => (
                <option value={co.code}>{tr(co.name_json, 'is')}</option>
              ))}
            </select>
          </div>
          <LangFields name="cityname" label="Heiti borgar" json="{}" />
          <button class="btn btn-primary" type="submit">
            Bæta við borg
          </button>
        </form>
      </div>
      <h2>Skráð</h2>
      <ul class="location-list">
        {countries.map((co) => (
          <li>
            <strong>
              {tr(co.name_json, 'is')} ({co.code})
            </strong>
            :{' '}
            {cities
              .filter((c) => c.country_code === co.code)
              .map((c) => tr(c.name_json, 'is'))
              .join(', ') || '–'}
          </li>
        ))}
      </ul>
    </>
  )
}

/* ---------- Fastar síður ---------- */

export function PagesList({ pages }: { pages: Page[] }) {
  return (
    <>
      <h1>Síður</h1>
      <ul>
        {pages.map((p) => (
          <li>
            <a href={`/admin/pages/${p.slug}`}>{tr(p.title_json, 'is')}</a>
          </li>
        ))}
      </ul>
    </>
  )
}

export function PageForm({ page }: { page: Page }) {
  return (
    <>
      <p class="breadcrumb">
        <a href="/admin/pages">← Síður</a>
      </p>
      <h1>{tr(page.title_json, 'is')}</h1>
      <form method="post" class="stack card card-body">
        <LangFields name="title" label="Titill" json={page.title_json} />
        <LangFields name="body" label="Texti" json={page.body_json} textarea rows={14} help={MD_HELP} />
        <div class="actions">
          <button class="btn btn-primary" type="submit">
            Vista síðu
          </button>
        </div>
      </form>
    </>
  )
}

/* ---------- Stillingar: forsíða, mynd af Björk, samfélagsmiðlar ---------- */

export function SettingsForm({ settings }: { settings: Settings }) {
  return (
    <>
      <h1>Forsíða og Björk</h1>
      <p class="lead">Mynd af þér, textinn efst á forsíðunni, stutta kynningin og tenglar á samfélagsmiðla.</p>

      <section class="card card-body stack lock-box" aria-labelledby="lock-h">
        <h2 id="lock-h">Læsing á meðan vefurinn er í smíðum</h2>
        {settings.site_locked === '1' ? (
          <p>
            <strong>Vefurinn er læstur.</strong> Gestir sjá aðeins síðuna „Í smíðum“. Þú sérð allan vefinn á meðan þú ert skráð(ur) inn.
          </p>
        ) : (
          <p>
            <strong>Vefurinn er opinn</strong> öllum.
          </p>
        )}
        <form method="post" action="/admin/settings/lock">
          <input type="hidden" name="locked" value={settings.site_locked === '1' ? '0' : '1'} />
          <button class={settings.site_locked === '1' ? 'btn btn-primary' : 'btn'} type="submit">
            {settings.site_locked === '1' ? 'Opna vefinn fyrir öllum' : 'Læsa vefnum'}
          </button>
        </form>
      </section>

      <section class="card card-body stack" aria-labelledby="portrait-h">
        <h2 id="portrait-h">Mynd af Björk</h2>
        <p class="help">Birtist á forsíðunni, í kynningunni og neðst á öllum síðum. Best er skammsnið (hærri en breiðari), að minnsta kosti 1000 px á hæð.</p>
        {settings.portrait_key ? (
          <img src={photoUrl(settings.portrait_key)} alt="" width="200" class="settings-portrait" />
        ) : (
          <p>Engin mynd hefur verið sett inn.</p>
        )}
        <form method="post" action="/admin/settings/portrait" enctype="multipart/form-data" class="stack">
          <div class="field">
            <label for="portrait">{settings.portrait_key ? 'Skipta um mynd' : 'Velja mynd'}</label>
            <input id="portrait" name="portrait" type="file" accept="image/jpeg,image/png,image/webp,image/avif" required />
          </div>
          <div class="actions">
            <button class="btn btn-primary" type="submit">
              Hlaða upp
            </button>
          </div>
        </form>
        {settings.portrait_key && (
          <form method="post" action="/admin/settings/portrait/delete">
            <button class="btn btn-danger" type="submit">
              Fjarlægja mynd
            </button>
          </form>
        )}
      </section>

      <form method="post" action="/admin/settings" class="stack card card-body">
        <h2>Textar</h2>
        <LangFields name="portrait_alt" label="Lýsing á myndinni (fyrir skjálesara)" json={settings.portrait_alt_json} help="Til dæmis: Björk brosandi í hjólastól við Gullfoss." />
        <LangFields name="hero_title" label="Fyrirsögn á forsíðu" json={settings.hero_title_json} />
        <LangFields name="hero_text" label="Inngangstexti á forsíðu" json={settings.hero_text_json} textarea rows={4} />
        <LangFields name="bio" label="Stutt kynning (hliðardálkur og fótur)" json={settings.bio_json} textarea rows={3} />
        <fieldset class="stack">
          <legend>Samfélagsmiðlar</legend>
          <p class="help">Heil slóð sem byrjar á https://. Skildu eftir autt til að fela.</p>
          <div class="field">
            <label for="instagram_url">Instagram</label>
            <input id="instagram_url" name="instagram_url" type="url" value={settings.instagram_url} placeholder="https://www.instagram.com/..." />
          </div>
          <div class="field">
            <label for="facebook_url">Facebook</label>
            <input id="facebook_url" name="facebook_url" type="url" value={settings.facebook_url} placeholder="https://www.facebook.com/..." />
          </div>
          <div class="field">
            <label for="youtube_url">YouTube</label>
            <input id="youtube_url" name="youtube_url" type="url" value={settings.youtube_url} placeholder="https://www.youtube.com/..." />
          </div>
        </fieldset>
        <div class="actions">
          <button class="btn btn-primary" type="submit">
            Vista
          </button>
        </div>
      </form>
    </>
  )
}
