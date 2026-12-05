import type { Child } from 'hono/jsx'
import { LANGS, LANG_NAMES, dict, tr, type Lang } from '../i18n'
import type { Settings } from '../db'
import { photoUrl } from '../util'

export const href = (lang: Lang, path = '') => `/${lang}${path}`

type LayoutProps = {
  lang: Lang
  title?: string
  description?: string
  /** Slóð síðunnar án tungumálsforskeytis, notuð í tungumálaskipti og hreflang */
  path: string
  /** Hvaða valmyndaratriði er virkt */
  current?: 'home' | 'search' | 'stories' | 'destinations' | 'submit' | 'business' | 'about'
  siteUrl: string
  settings: Settings
  /** Innskráð(ur) að skoða læstan vef */
  preview?: boolean
  children: Child
}

/** Tenglar á samfélagsmiðla úr stillingum. Táknin eru skraut; nafn miðilsins er lesið upp. */
export function SocialLinks({ settings, class: cls = 'social' }: { settings: Settings; class?: string }) {
  const icons: Record<string, Child> = {
    Instagram: (
      <g fill="none" stroke="currentColor" stroke-width="2">
        <rect x="3.5" y="3.5" width="17" height="17" rx="5" />
        <circle cx="12" cy="12" r="4" />
        <circle cx="17.3" cy="6.7" r="0.6" fill="currentColor" />
      </g>
    ),
    Facebook: <path fill="currentColor" d="M13.5 21v-7.5h2.5l.4-3h-2.9V8.6c0-.9.3-1.5 1.5-1.5h1.5V4.4c-.3 0-1.2-.1-2.2-.1-2.2 0-3.7 1.3-3.7 3.8v2.4H8v3h2.6V21h2.9Z" />,
    YouTube: (
      <path
        fill="currentColor"
        d="M21.6 7.2a2.5 2.5 0 0 0-1.8-1.8C18.2 5 12 5 12 5s-6.2 0-7.8.4A2.5 2.5 0 0 0 2.4 7.2 26 26 0 0 0 2 12a26 26 0 0 0 .4 4.8 2.5 2.5 0 0 0 1.8 1.8c1.6.4 7.8.4 7.8.4s6.2 0 7.8-.4a2.5 2.5 0 0 0 1.8-1.8A26 26 0 0 0 22 12a26 26 0 0 0-.4-4.8ZM10 15V9l5.2 3L10 15Z"
      />
    ),
  }
  const links = (
    [
      ['Instagram', settings.instagram_url],
      ['Facebook', settings.facebook_url],
      ['YouTube', settings.youtube_url],
    ] as const
  ).filter(([, url]) => /^https:\/\//.test(url))
  if (!links.length) return null
  return (
    <ul class={cls}>
      {links.map(([name, url]) => (
        <li>
          <a href={url} rel="noopener me">
            <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false">
              {icons[name]}
            </svg>
            <span class="visually-hidden">{name}</span>
          </a>
        </li>
      ))}
    </ul>
  )
}

export function Layout({ lang, title, description, path, current, siteUrl, settings, preview, children }: LayoutProps) {
  const t = dict(lang)
  const fullTitle = title ? `${title} | ${t.siteName}` : `${t.siteName}: ${t.tagline}`
  const nav: [NonNullable<LayoutProps['current']>, string, string][] = [
    ['stories', '/stories', t.nav.stories],
    ['destinations', '/destinations', t.nav.destinations],
    ['search', '/places', t.nav.search],
    ['about', '/about', t.nav.about],
    ['submit', '/submit', t.nav.submit],
  ]
  const bio = tr(settings.bio_json, lang)
  return (
    <html lang={lang}>
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>{fullTitle}</title>
        <meta name="description" content={description || t.tagline} />
        <link rel="preload" href="/fonts/heading-700.woff2" as="font" type="font/woff2" crossorigin="" />
        <link rel="stylesheet" href="/styles.css" />
        <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
        {LANGS.map((l) => (
          <link rel="alternate" hreflang={l} href={`${siteUrl}/${l}${path}`} />
        ))}
        <link rel="alternate" hreflang="x-default" href={`${siteUrl}/is${path}`} />
        <meta property="og:title" content={fullTitle} />
        <meta property="og:description" content={description || t.tagline} />
        {settings.portrait_key && <meta property="og:image" content={`${siteUrl}${photoUrl(settings.portrait_key)}`} />}
      </head>
      <body id="top">
        <a class="skip-link" href="#main">
          {t.skipToContent}
        </a>
        <header class="site-header">
          {preview && (
            <div class="preview-banner" role="note">
              <p class="container">
                {t.comingSoon.previewBanner} <a href="/admin/settings">{t.comingSoon.previewManage}</a>
              </p>
            </div>
          )}
          <div class="topbar">
            <div class="container topbar-inner">
              <p class="topbar-tagline">{t.tagline}</p>
              <div class="topbar-tools">
                <SocialLinks settings={settings} class="social social-small" />
                <nav class="lang-switch" aria-label={t.langSwitch}>
                  <ul>
                    {LANGS.map((l) => (
                      <li>
                        {l === lang ? (
                          <span aria-current="true" lang={l}>
                            {LANG_NAMES[l]}
                          </span>
                        ) : (
                          <a href={`/${l}${path}`} lang={l} hreflang={l}>
                            {LANG_NAMES[l]}
                          </a>
                        )}
                      </li>
                    ))}
                  </ul>
                </nav>
              </div>
            </div>
          </div>
          <div class="container masthead">
            <a class="brand" href={href(lang)} aria-current={current === 'home' ? 'page' : undefined}>
              <img src="/favicon.svg" alt="" width="52" height="52" />
              <span class="brand-text">
                <span class="brand-name">{t.siteName}</span>
              </span>
            </a>
          </div>
          <nav class="main-nav" aria-label={t.nav.label}>
            <ul class="container">
              {nav.map(([key, p, label]) => (
                <li>
                  <a href={href(lang, p)} aria-current={current === key ? 'page' : undefined}>
                    {label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </header>
        <main id="main" tabindex={-1}>
          {children}
        </main>
        <footer class="site-footer">
          <div class="container footer-grid">
            <div>
              <h2 id="f-about" class="footer-title">
                {t.footer.about}
              </h2>
              <div class="footer-about">
                {settings.portrait_key && (
                  <img src={photoUrl(settings.portrait_key)} alt="" width="72" height="72" loading="lazy" class="footer-portrait" />
                )}
                {bio && <p>{bio}</p>}
              </div>
              <SocialLinks settings={settings} />
            </div>
            <nav aria-labelledby="f-explore">
              <h2 id="f-explore" class="footer-title">
                {t.footer.explore}
              </h2>
              <ul class="footer-links">
                {nav.map(([, p, label]) => (
                  <li>
                    <a href={href(lang, p)}>{label}</a>
                  </li>
                ))}
              </ul>
            </nav>
            <nav aria-labelledby="f-info">
              <h2 id="f-info" class="footer-title">
                {t.footer.info}
              </h2>
              <ul class="footer-links">
                <li>
                  <a href={href(lang, '/business')}>{t.nav.business}</a>
                </li>
                <li>
                  <a href={href(lang, '/privacy')}>{t.footer.privacy}</a>
                </li>
                <li>
                  <a href={href(lang, '/accessibility')}>{t.footer.accessibility}</a>
                </li>
              </ul>
            </nav>
          </div>
          <div class="footer-bottom">
            <div class="container footer-bottom-inner">
              <p>
                © {new Date().getFullYear()} {t.siteName} · {t.tagline}
              </p>
              <a href="#top">{t.footer.backToTop} ↑</a>
            </div>
          </div>
        </footer>
      </body>
    </html>
  )
}
