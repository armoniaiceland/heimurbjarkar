import { is } from './is'
import { en } from './en'

// Til að bæta við tungumáli: búa til nýja orðabók (t.d. de.ts) og bæta henni hér við.
export const LANGS = ['is', 'en'] as const
export type Lang = (typeof LANGS)[number]
export const DEFAULT_LANG: Lang = 'is'

export type Dict = typeof is
const dicts: Record<Lang, Dict> = { is, en }

export const LANG_NAMES: Record<Lang, string> = { is: 'Íslenska', en: 'English' }

export function isLang(v: string | undefined): v is Lang {
  return !!v && (LANGS as readonly string[]).includes(v)
}

export function dict(lang: Lang): Dict {
  return dicts[lang]
}

/** Velur texta úr JSON-þýðingu. Fellur aftur á sjálfgefið tungumál og síðan hvað sem er. */
export function tr(json: string | null | undefined | Record<string, string>, lang: Lang): string {
  if (!json) return ''
  let obj: Record<string, string>
  if (typeof json === 'string') {
    try {
      obj = JSON.parse(json)
    } catch {
      return json
    }
  } else obj = json
  return obj[lang] || obj[DEFAULT_LANG] || Object.values(obj).find(Boolean) || ''
}

/** Segir hvort textinn sé aðeins til á öðru tungumáli (til að merkja með lang-eigind). */
export function trLang(json: string | null | undefined, lang: Lang): Lang {
  if (!json) return lang
  try {
    const obj = JSON.parse(json) as Record<string, string>
    if (obj[lang]) return lang
    if (obj[DEFAULT_LANG]) return DEFAULT_LANG
    const k = Object.keys(obj).find((k) => obj[k])
    return isLang(k) ? k : lang
  } catch {
    return lang
  }
}

const MONTHS: Record<Lang, string[]> = {
  is: ['janúar', 'febrúar', 'mars', 'apríl', 'maí', 'júní', 'júlí', 'ágúst', 'september', 'október', 'nóvember', 'desember'],
  en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
}

// Mánaðaheiti eru skrifuð út því keyrsluumhverfið hefur ekki alltaf íslensk staðargögn.
export function formatDate(iso: string | null | undefined, lang: Lang): string {
  if (!iso) return ''
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso)
  if (!m) return iso
  const [, y, mo, d] = m
  const month = MONTHS[lang][Number(mo) - 1]
  return lang === 'is' ? `${Number(d)}. ${month} ${y}` : `${Number(d)} ${month} ${y}`
}
