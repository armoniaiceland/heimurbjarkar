// Kyrrstæðar skrár eru bakaðar inn í Workerinn í stað Workers Assets.
// Ástæða: upphleðsla Assets notar einnota lykil í Authorization-hausnum,
// sem proxy-þjónninn í Claude-umhverfinu skrifar yfir. Skrárnar eru fáar og litlar.
import type { Hono } from 'hono'
import type { Env } from './types'
import styles from '../public/styles.css'
import favicon from '../public/favicon.svg'

const FILES: Record<string, { body: string; type: string }> = {
  '/styles.css': { body: styles, type: 'text/css; charset=utf-8' },
  '/favicon.svg': { body: favicon, type: 'image/svg+xml' },
}

export function serveStatic(app: Hono<Env>) {
  for (const [path, f] of Object.entries(FILES)) {
    app.get(path, (c) => c.body(f.body, 200, { 'content-type': f.type, 'cache-control': 'public, max-age=3600' }))
  }
}
