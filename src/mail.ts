import type { Bindings } from './types'

/** Sendir Björk tilkynningu um nýja innsendingu ef NOTIFY_EMAIL og RESEND_API_KEY eru stillt. */
export async function notifyNewSubmission(
  env: Bindings,
  s: { id: number; kind: string; place: string; city: string; photos: number },
) {
  if (!env.NOTIFY_EMAIL || !env.RESEND_API_KEY) return
  const link = `${env.SITE_URL}/admin/submissions/${s.id}`
  const lines = [
    `Ný innsending (#${s.id}) á Heimi Bjarkar.`,
    `Tegund: ${s.kind}`,
    s.place && `Staður: ${s.place}`,
    s.city && `Borg: ${s.city}`,
    `Myndir: ${s.photos}`,
    '',
    `Skoða: ${link}`,
  ].filter((l): l is string => typeof l === 'string')
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { authorization: `Bearer ${env.RESEND_API_KEY}`, 'content-type': 'application/json' },
    body: JSON.stringify({
      from: env.MAIL_FROM,
      to: [env.NOTIFY_EMAIL],
      subject: `Ný innsending #${s.id}${s.place ? `: ${s.place}` : ''}`,
      text: lines.join('\n'),
    }),
  })
  if (!res.ok) throw new Error(`Resend ${res.status}: ${await res.text()}`)
}
