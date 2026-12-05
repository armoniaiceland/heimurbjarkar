import type { Lang } from './i18n'

export type Bindings = {
  DB: D1Database
  MEDIA: R2Bucket
  SITE_URL: string
  NOTIFY_EMAIL: string
  MAIL_FROM: string
  ADMIN_PASSWORD: string
  SESSION_SECRET: string
  RESEND_API_KEY?: string
}

export type Env = { Bindings: Bindings; Variables: { lang: Lang; preview?: boolean } }

export type Country = { code: string; name_json: string }
export type City = { id: number; country_code: string; slug: string; name_json: string }
export type Category = { slug: string; name_json: string; sort: number }
export type FeatureGroup = { key: string; label_json: string; sort: number }
export type Feature = {
  key: string
  group_key: string
  type: 'bool' | 'number' | 'text'
  unit: string | null
  label_json: string
  help_json: string | null
  filter: 'bool' | 'min' | 'max' | null
  sort: number
}

export type Place = {
  id: number
  slug: string
  name: string
  category_slug: string
  city_id: number
  address: string | null
  lat: number | null
  lng: number | null
  website: string | null
  phone: string | null
  email: string | null
  description_json: string
  price_json: string
  verified_at: string | null
  verified_note_json: string
  status: 'draft' | 'published'
  created_at: string
  updated_at: string
}

export type PlaceRow = Place & {
  city_name_json: string
  city_slug: string
  country_code: string
  country_name_json: string
  category_name_json: string
  cover_key: string | null
  cover_alt_json: string | null
}

export type PlaceFeature = { place_id: number; feature_key: string; value: string; note_json: string }

export type Story = {
  id: number
  slug: string
  title_json: string
  excerpt_json: string
  body_json: string
  city_id: number | null
  status: 'draft' | 'published'
  published_at: string | null
  created_at: string
  updated_at: string
}

export type Photo = {
  id: number
  r2_key: string
  place_id: number | null
  story_id: number | null
  alt_json: string
  sort: number
}

export type Submission = {
  id: number
  kind: string
  name: string | null
  email: string | null
  organisation: string | null
  place_name: string | null
  city: string | null
  country: string | null
  message: string
  photo_keys_json: string
  lang: string
  consent: number
  status: 'new' | 'done' | 'archived'
  admin_note: string | null
  created_at: string
}

export type Page = { slug: string; title_json: string; body_json: string; updated_at: string }
