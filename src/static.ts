// Kyrrstæðar skrár eru bakaðar inn í Workerinn í stað Workers Assets.
// Ástæða: upphleðsla Assets notar einnota lykil í Authorization-hausnum,
// sem proxy-þjónninn í Claude-umhverfinu skrifar yfir. Skrárnar eru fáar og litlar.
import type { Hono } from 'hono'
import type { Env } from './types'
import styles from '../public/styles.css'
import favicon from '../public/favicon.svg'
import heading600 from '@fontsource/barlow-condensed/files/barlow-condensed-latin-600-normal.woff2'
import heading700 from '@fontsource/barlow-condensed/files/barlow-condensed-latin-700-normal.woff2'

const FILES: Record<string, { body: string | ArrayBuffer; type: string; cache: string }> = {
  '/styles.css': { body: styles, type: 'text/css; charset=utf-8', cache: 'public, max-age=3600' },
  '/favicon.svg': { body: favicon, type: 'image/svg+xml', cache: 'public, max-age=86400' },
  '/fonts/heading-600.woff2': { body: heading600, type: 'font/woff2', cache: 'public, max-age=31536000, immutable' },
  '/fonts/heading-700.woff2': { body: heading700, type: 'font/woff2', cache: 'public, max-age=31536000, immutable' },
}

export function serveStatic(app: Hono<Env>) {
  for (const [path, f] of Object.entries(FILES)) {
    app.get(path, (c) => c.body(f.body, 200, { 'content-type': f.type, 'cache-control': f.cache }))
  }
}
