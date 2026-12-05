import { dict, type Lang } from '../i18n'
import { href } from './layout'

export const SUBMISSION_KINDS = ['info', 'story', 'tip', 'correction', 'business'] as const

export type SubmitValues = {
  kind: string
  place_name: string
  city: string
  country: string
  message: string
  name: string
  email: string
  organisation: string
  consent: boolean
}

export function SubmitPage({
  lang,
  values,
  errors = {},
}: {
  lang: Lang
  values: SubmitValues
  errors?: Record<string, string>
}) {
  const t = dict(lang)
  const errKeys = Object.keys(errors)
  const req = (
    <span class="req">
      {' '}
      {t.submit.required}
    </span>
  )
  const err = (key: string) =>
    errors[key] ? (
      <p class="field-error" id={`err-${key}`}>
        {errors[key]}
      </p>
    ) : null
  const described = (key: string, help?: string) =>
    [help, errors[key] ? `err-${key}` : ''].filter(Boolean).join(' ') || undefined
  return (
    <div class="container section narrow">
      <h1>{t.submit.title}</h1>
      <p class="lead">{t.submit.intro}</p>

      {errKeys.length > 0 && (
        <div class="error-summary" role="alert" tabindex={-1} id="error-summary">
          <h2 class="h3">{t.submit.errorTitle}</h2>
          <ul>
            {errKeys.map((k) => (
              <li>
                <a href={`#${k === 'consent' ? 'consent' : k === 'photos' ? 'photos' : k}`}>{errors[k]}</a>
              </li>
            ))}
          </ul>
        </div>
      )}

      <form method="post" action={href(lang, '/submit')} enctype="multipart/form-data" class="stack" novalidate>
        <fieldset>
          <legend>
            {t.submit.kind}
            {req}
          </legend>
          {SUBMISSION_KINDS.map((k) => (
            <div class="check-row">
              <input type="radio" id={`kind-${k}`} name="kind" value={k} checked={values.kind === k} />
              <label for={`kind-${k}`}>{t.submit.kinds[k]}</label>
            </div>
          ))}
        </fieldset>

        <div class="field">
          <label for="place_name">{t.submit.placeName}</label>
          <input id="place_name" name="place_name" type="text" value={values.place_name} autocomplete="off" />
        </div>
        <div class="two-col">
          <div class="field">
            <label for="city">{t.submit.city}</label>
            <input id="city" name="city" type="text" value={values.city} autocomplete="address-level2" />
          </div>
          <div class="field">
            <label for="country">{t.submit.country}</label>
            <input id="country" name="country" type="text" value={values.country} autocomplete="country-name" />
          </div>
        </div>

        <div class={`field${errors.message ? ' has-error' : ''}`}>
          <label for="message">
            {t.submit.message}
            {req}
          </label>
          <p class="help" id="message-help">
            {t.submit.messageHelp}
          </p>
          {err('message')}
          <textarea
            id="message"
            name="message"
            rows={8}
            required
            aria-required="true"
            aria-invalid={errors.message ? 'true' : undefined}
            aria-describedby={described('message', 'message-help')}
          >
            {values.message}
          </textarea>
        </div>

        <div class={`field${errors.photos ? ' has-error' : ''}`}>
          <label for="photos">{t.submit.photos}</label>
          <p class="help" id="photos-help">
            {t.submit.photosHelp}
          </p>
          {err('photos')}
          <input
            id="photos"
            name="photos"
            type="file"
            accept="image/jpeg,image/png,image/webp,image/heic,image/heif"
            multiple
            aria-invalid={errors.photos ? 'true' : undefined}
            aria-describedby={described('photos', 'photos-help')}
          />
        </div>

        <div class="two-col">
          <div class="field">
            <label for="name">{t.submit.name}</label>
            <input id="name" name="name" type="text" value={values.name} autocomplete="name" />
          </div>
          <div class={`field${errors.email ? ' has-error' : ''}`}>
            <label for="email">{t.submit.email}</label>
            <p class="help" id="email-help">
              {t.submit.emailHelp}
            </p>
            {err('email')}
            <input
              id="email"
              name="email"
              type="email"
              value={values.email}
              autocomplete="email"
              aria-invalid={errors.email ? 'true' : undefined}
              aria-describedby={described('email', 'email-help')}
            />
          </div>
        </div>

        <div class="field">
          <label for="organisation">{t.submit.organisation}</label>
          <input id="organisation" name="organisation" type="text" value={values.organisation} autocomplete="organization" />
        </div>

        {/* Gildra fyrir ruslpóstvélmenni: ósýnileg fólki og skjálesurum */}
        <div class="hp" aria-hidden="true">
          <label for="website">Website</label>
          <input id="website" name="website" type="text" tabindex={-1} autocomplete="off" />
        </div>

        <div class={`check-row consent${errors.consent ? ' has-error' : ''}`}>
          {err('consent')}
          <input
            type="checkbox"
            id="consent"
            name="consent"
            value="1"
            checked={values.consent}
            aria-invalid={errors.consent ? 'true' : undefined}
            aria-describedby={errors.consent ? 'err-consent' : undefined}
          />
          <label for="consent">
            {t.submit.consent}
            {req}
          </label>
        </div>

        <div class="actions">
          <button type="submit" class="btn btn-primary">
            {t.submit.send}
          </button>
        </div>
      </form>
    </div>
  )
}

export function ThanksPage({ lang }: { lang: Lang }) {
  const t = dict(lang)
  return (
    <div class="container section narrow">
      <div class="success-box" role="status">
        <h1>{t.submit.thanksTitle}</h1>
        <p>{t.submit.thanksText}</p>
      </div>
      <p>
        <a href={href(lang, '/places')}>{t.nav.search}</a> · <a href={href(lang)}>{t.nav.home}</a>
      </p>
    </div>
  )
}
