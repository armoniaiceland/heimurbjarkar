import { LANGS, LANG_NAMES, dict, tr, type Lang } from '../i18n'
import type { Settings } from '../db'
import { photoUrl } from '../util'
import { SocialLinks } from './layout'

/** Eina síðan sem gestir sjá á meðan vefurinn er læstur. */
export function ComingSoon({ lang, settings }: { lang: Lang; settings: Settings }) {
  const t = dict(lang)
  const c = t.comingSoon
  const hasSocial = [settings.instagram_url, settings.facebook_url, settings.youtube_url].some((u) => /^https:\/\//.test(u))
  return (
    <html lang={lang}>
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="robots" content="noindex" />
        <title>{`${t.siteName}: ${c.kicker}`}</title>
        <meta name="description" content={c.title} />
        <link rel="preload" href="/fonts/heading-700.woff2" as="font" type="font/woff2" crossorigin="" />
        <link rel="stylesheet" href="/styles.css" />
        <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
      </head>
      <body class="soon">
        <header class="soon-top">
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
          <div class="soon-card">
            <p class="soon-brand">
              <img src="/favicon.svg" alt="" width="56" height="56" />
              <span class="brand-name">{t.siteName}</span>
            </p>
            {settings.portrait_key && (
              <img
                class="soon-portrait"
                src={photoUrl(settings.portrait_key)}
                alt={tr(settings.portrait_alt_json, lang)}
                width="160"
                height="160"
              />
            )}
            <p class="kicker kicker-light">{c.kicker}</p>
            <h1>{c.title}</h1>
            <p>{c.text}</p>
            <p>{c.text2}</p>
            {hasSocial && (
              <>
                <h2 class="soon-follow">{c.follow}</h2>
                <SocialLinks settings={settings} />
              </>
            )}
          </div>
        </main>
      </body>
    </html>
  )
}
