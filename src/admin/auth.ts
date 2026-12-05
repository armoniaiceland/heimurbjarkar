import type { Context, Next } from 'hono'
import { deleteCookie, getSignedCookie, setSignedCookie } from 'hono/cookie'
import type { Env } from '../types'

const COOKIE = 'hb_admin'
const MAX_AGE = 14 * 24 * 3600

async function sha256(s: string) {
  return new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))
}

/** Samanburður í föstum tíma svo ekki sé hægt að giska á lykilorð út frá svartíma. */
export async function passwordMatches(input: string, expected: string) {
  if (!expected) return false
  const [a, b] = await Promise.all([sha256(input), sha256(expected)])
  let diff = 0
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i]
  return diff === 0
}

export async function startSession(c: Context<Env>) {
  await setSignedCookie(c, COOKIE, String(Date.now() + MAX_AGE * 1000), c.env.SESSION_SECRET, {
    httpOnly: true,
    secure: new URL(c.req.url).protocol === 'https:',
    sameSite: 'Strict',
    // Gild á öllum vefnum svo innskráð geti forskoðað læstan vef
    path: '/',
    maxAge: MAX_AGE,
  })
}

export function endSession(c: Context<Env>) {
  deleteCookie(c, COOKIE, { path: '/' })
  deleteCookie(c, COOKIE, { path: '/admin' })
}

/** Er notandinn skráður inn í stjórnborðið? */
export async function isAdmin(c: Context<Env>) {
  if (!c.env.SESSION_SECRET) return false
  const v = await getSignedCookie(c, c.env.SESSION_SECRET, COOKIE)
  return !!v && Number(v) >= Date.now()
}

export async function requireAdmin(c: Context<Env>, next: Next) {
  if (!c.env.SESSION_SECRET || !c.env.ADMIN_PASSWORD) return c.text('Stjórnborð er ekki uppsett (vantar leyndarmál).', 503)
  if (!(await isAdmin(c))) return c.redirect('/admin/login', 302)
  await next()
}
