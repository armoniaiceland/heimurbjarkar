import type { Child } from 'hono/jsx'
import { LANGS, LANG_NAMES, dict, type Lang } from '../i18n'

export const href = (lang: Lang, path = '') => `/${lang}${path}`

type LayoutProps = {
  lang: Lang
  title?: string
  description?: string
  /** Slóð síðunnar án tungumálsforskeytis, notuð í tungumálaskipti og hreflang */
  path: string
  /** Hvaða valmyndaratriði er virkt */
  current?: 'home' | 'search' | 'stories' | 'submit' | 'business' | 'about'
  siteUrl: string
  children: Child
}

export function Layout({ lang, title, description, path, current, siteUrl, children }: LayoutProps) {
  const t = dict(lang)
  const fullTitle = title ? `${title} | ${t.siteName}` : `${t.siteName}: ${t.tagline}`
  const nav: [NonNullable<LayoutProps['current']>, string, string][] = [
    ['search', '/places', t.nav.search],
    ['stories', '/stories', t.nav.stories],
    ['submit', '/submit', t.nav.submit],
    ['business', '/business', t.nav.business],
    ['about', '/about', t.nav.about],
  ]
  return (
    <html lang={lang}>
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>{fullTitle}</title>
        <meta name="description" content={description || t.tagline} />
        <link rel="stylesheet" href="/styles.css" />
        <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
        {LANGS.map((l) => (
          <link rel="alternate" hreflang={l} href={`${siteUrl}/${l}${path}`} />
        ))}
        <link rel="alternate" hreflang="x-default" href={`${siteUrl}/is${path}`} />
        <meta property="og:title" content={fullTitle} />
        <meta property="og:description" content={description || t.tagline} />
      </head>
      <body>
        <a class="skip-link" href="#main">
          {t.skipToContent}
        </a>
        <header class="site-header">
          <div class="container header-inner">
            <a class="brand" href={href(lang)} aria-current={current === 'home' ? 'page' : undefined}>
              <img src="/favicon.svg" alt="" width="36" height="36" />
              <span>{t.siteName}</span>
            </a>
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
          <div class="container footer-inner">
            <p>
              <strong>{t.siteName}</strong> · {t.tagline}
            </p>
            <ul>
              <li>
                <a href={href(lang, '/submit')}>{t.footer.contribute}</a>
              </li>
              <li>
                <a href={href(lang, '/privacy')}>{t.footer.privacy}</a>
              </li>
              <li>
                <a href={href(lang, '/accessibility')}>{t.footer.accessibility}</a>
              </li>
            </ul>
          </div>
        </footer>
      </body>
    </html>
  )
}
