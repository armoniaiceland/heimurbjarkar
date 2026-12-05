import type { Child } from 'hono/jsx'
import { LANGS, LANG_NAMES, dict, tr, type Lang } from '../i18n'
import type { Settings } from '../db'
import { photoUrl } from '../util'
import { SocialLinks } from './layout'

const Icon = ({ children }: { children: Child }) => (
  <svg class="soon-icon" viewBox="0 0 24 24" width="28" height="28" aria-hidden="true" focusable="false">
    <g fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
      {children}
    </g>
  </svg>
)

/** Skrautmynd: næturhiminn með norðurljósum, stjörnum og fjöllum. */
function Night() {
  const stars = [
    [40, 60, 1.4], [120, 30, 1], [210, 90, 1.2], [300, 40, 0.9], [380, 110, 1.3], [450, 50, 1],
    [70, 150, 0.8], [260, 160, 1], [420, 190, 0.8], [160, 210, 1.1], [340, 230, 0.9], [30, 250, 1],
  ]
  return (
    <svg class="soon-night" viewBox="0 0 480 560" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#07191e" />
          <stop offset="0.6" stop-color="#0d2a31" />
          <stop offset="1" stop-color="#114650" />
        </linearGradient>
        <linearGradient id="aur1" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stop-color="#5ee0b5" stop-opacity="0" />
          <stop offset="0.4" stop-color="#5ee0b5" stop-opacity="0.75" />
          <stop offset="1" stop-color="#3fb8c9" stop-opacity="0" />
        </linearGradient>
        <linearGradient id="aur2" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stop-color="#9be38f" stop-opacity="0" />
          <stop offset="0.6" stop-color="#9be38f" stop-opacity="0.5" />
          <stop offset="1" stop-color="#5ee0b5" stop-opacity="0" />
        </linearGradient>
        <filter id="blur" x="-20%" y="-50%" width="140%" height="200%">
          <feGaussianBlur stdDeviation="14" />
        </filter>
      </defs>
      <rect width="480" height="560" fill="url(#sky)" />
      {stars.map(([x, y, r]) => (
        <circle cx={x} cy={y} r={r} fill="#fff" opacity="0.8" />
      ))}
      <g filter="url(#blur)">
        <path d="M-40 230 C 80 120, 200 260, 300 150 S 470 90, 540 140" stroke="url(#aur1)" stroke-width="46" fill="none" />
        <path d="M-40 300 C 100 220, 220 320, 340 230 S 470 200, 540 220" stroke="url(#aur2)" stroke-width="30" fill="none" />
      </g>
      <circle cx="372" cy="96" r="22" fill="#f4c95d" />
      <circle cx="382" cy="90" r="20" fill="#0b2228" />
      <path d="M0 420 L70 340 L120 380 L190 290 L260 370 L320 320 L400 390 L480 330 L480 560 L0 560 Z" fill="#1a5560" />
      <path d="M190 290 L164 323 L176 318 L186 328 L196 316 L208 324 L218 322 Z" fill="#e6f0f0" opacity="0.9" />
      <path d="M320 320 L301 337 L311 334 L319 341 L327 333 L338 336 Z" fill="#e6f0f0" opacity="0.75" />
      <path d="M0 470 L90 400 L150 440 L230 380 L300 445 L380 400 L480 450 L480 560 L0 560 Z" fill="#0f3b43" />
      <path d="M0 520 C 120 490, 240 530, 360 500 S 480 510, 480 510 L480 560 L0 560 Z" fill="#071d22" />
    </svg>
  )
}

/** Eina síðan sem gestir sjá á meðan vefurinn er læstur. */
export function ComingSoon({ lang, settings }: { lang: Lang; settings: Settings }) {
  const t = dict(lang)
  const c = t.comingSoon
  const hasSocial = [settings.instagram_url, settings.facebook_url, settings.youtube_url].some((u) => /^https:\/\//.test(u))
  const features: [Child, string, string][] = [
    [
      <>
        <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z" />
        <path d="M4 20.5A2.5 2.5 0 0 1 6.5 18H20v3H6.5" />
      </>,
      c.f1Title,
      c.f1Text,
    ],
    [
      <>
        <rect x="2.5" y="8" width="19" height="8" rx="1.5" />
        <path d="M6.5 8v3M10 8v4M13.5 8v3M17 8v4" />
      </>,
      c.f2Title,
      c.f2Text,
    ],
    [
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9S14.5 18.4 12 21c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z" />
      </>,
      c.f3Title,
      c.f3Text,
    ],
  ]
  return (
    <html lang={lang}>
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="robots" content="noindex" />
        <title>{`${t.siteName}: ${c.kicker}`}</title>
        <meta name="description" content={c.lead} />
        <meta property="og:title" content={c.title} />
        <meta property="og:description" content={c.lead} />
        <link rel="preload" href="/fonts/heading-700.woff2" as="font" type="font/woff2" crossorigin="" />
        <link rel="stylesheet" href="/styles.css" />
        <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
      </head>
      <body class="soon">
        <header class="soon-top">
          <p class="soon-brand">
            <img src="/favicon.svg" alt="" width="44" height="44" />
            <span class="brand-name">{t.siteName}</span>
          </p>
          <nav class="lang-switch" aria-label={t.langSwitch}>
            <ul>
              {LANGS.map((l) => (
                <li>
                  {l === lang ? (
                    <span aria-current="true" lang={l}>
                      {LANG_NAMES[l]}
                    </span>
                  ) : (
                    <a href={`/${l}`} lang={l} hreflang={l}>
                      {LANG_NAMES[l]}
                    </a>
                  )}
                </li>
              ))}
            </ul>
          </nav>
        </header>
        <main id="main" class="soon-main">
          <div class="soon-text">
            <p class="soon-pill">
              <span class="soon-dot" aria-hidden="true" />
              {c.kicker}
            </p>
            <h1>
              {c.titleStart} <em>{c.titleEnd}</em>
            </h1>
            <p class="soon-lead">{c.lead}</p>
            <h2 class="visually-hidden">{c.featuresLabel}</h2>
            <ul class="soon-features">
              {features.map(([icon, title, text]) => (
                <li>
                  <Icon>{icon}</Icon>
                  <h3>{title}</h3>
                  <p>{text}</p>
                </li>
              ))}
            </ul>
            <p class="soon-note">{c.text2}</p>
            {hasSocial && (
              <div class="soon-social">
                <h2>{c.follow}</h2>
                <SocialLinks settings={settings} />
              </div>
            )}
          </div>
          <div class="soon-art">
            <div class="soon-frame">
              <Night />
              {settings.portrait_key && (
                <img
                  class="soon-portrait"
                  src={photoUrl(settings.portrait_key)}
                  alt={tr(settings.portrait_alt_json, lang)}
                  width="480"
                  height="560"
                />
              )}
            </div>
          </div>
        </main>
        <footer class="soon-foot">
          <p>
            © {new Date().getFullYear()} {t.siteName} · {t.tagline}
          </p>
        </footer>
      </body>
    </html>
  )
}
