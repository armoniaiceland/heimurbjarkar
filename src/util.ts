import { Marked } from 'marked'

const escapeHtml = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

// Markdown fyrir ferðasögur og fastar síður. Hrátt HTML er birt sem texti, ekki keyrt.
const md = new Marked({
  gfm: true,
  breaks: true,
  renderer: {
    html({ text }) {
      return escapeHtml(text)
    },
    link({ href, title, tokens }) {
      const safe = /^(https?:|mailto:|\/|#)/i.test(href) ? href : '#'
      const ext = /^https?:/i.test(safe)
      const inner = this.parser.parseInline(tokens)
      return `<a href="${escapeHtml(safe)}"${title ? ` title="${escapeHtml(title)}"` : ''}${ext ? ' rel="noopener"' : ''}>${inner}</a>`
    },
    image({ href, text }) {
      const safe = /^(https?:|\/)/i.test(href) ? href : ''
      return safe ? `<img src="${escapeHtml(safe)}" alt="${escapeHtml(text)}" loading="lazy">` : ''
    },
  },
})

export function renderMarkdown(src: string): string {
  return md.parse(src || '', { async: false }) as string
}

export function photoUrl(key: string) {
  return '/media/' + key.split('/').map(encodeURIComponent).join('/')
}

/** Er dagsetningin eldri en eitt ár? */
export function isStale(iso: string | null) {
  if (!iso) return true
  return Date.now() - new Date(iso + 'T00:00:00Z').getTime() > 365 * 24 * 3600 * 1000
}

export function formatValue(value: string, unit: string | null, lang: 'is' | 'en') {
  const n = Number(value)
  // Þúsundaskil og aukastafir handskrifuð (íslensk staðargögn vantar stundum í keyrsluumhverfinu)
  let num = value
  if (!isNaN(n)) {
    const [int, dec] = String(n).split('.')
    const grouped = int.replace(/\B(?=(\d{3})+(?!\d))/g, lang === 'is' ? '.' : ',')
    num = dec ? grouped + (lang === 'is' ? ',' : '.') + dec : grouped
  }
  if (!unit || unit === 'stk') return String(num)
  return `${num} ${unit}`
}
