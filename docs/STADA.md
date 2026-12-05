# Staða verkefnisins

Síðast uppfært 5. desember 2026.

## Lokið

- Fyrsta útgáfa (A) er smíðuð: opinber vefur á íslensku og ensku, leit, staðir, ferðasögur, innsendingar og stjórnborð á `/admin`.
- Prófað staðbundið. axe-core fann engar villur, og allt ferlið frá innsendingu til birtingar virkar.

## Næsta skref: uppsetning í Cloudflare

Vefurinn á að fara í **Heimur Bjarkar**-aðganginn í Cloudflare. Lénið heimurbjarkar.is er þegar komið þangað.

**Ekki nota Cloudflare-tenginguna (MCP) í Claude.** Heimur Bjarkar-aðgangurinn er undir sömu innskráningu og Armonia-aðgangurinn, og tengingin bendir alltaf á Armonia.

Í staðinn er notaður API-lykill sem nær aðeins til Heimur Bjarkar-aðgangsins. Hann er vistaður sem network secret fyrir `api.cloudflare.com` í **Heimurbjarkar**-umhverfinu, og proxy-þjónninn setur hann inn. Wrangler þarf gervilykil, til dæmis `CLOUDFLARE_API_TOKEN=dummy`.

Skref:

1. Staðfesta lykilinn með `curl https://api.cloudflare.com/client/v4/accounts` og finna Account ID Heimur Bjarkar.
2. Setja `account_id` í `wrangler.jsonc`.
3. Búa til D1-gagnagrunninn og R2-geymsluna:
   ```
   wrangler d1 create heimurbjarkar
   wrangler r2 bucket create heimurbjarkar-media
   ```
   Setja `database_id` í `wrangler.jsonc`. R2 þarf fyrst að vera virkjað í aðganginum.
4. Keyra `npm run db:migrate:remote`. Ekki keyra `db/seed.sql` í framleiðslu, því það eru skálduð sýnigögn.
5. Setja leyndarmálin `ADMIN_PASSWORD` og `SESSION_SECRET` með `wrangler secret put`.
6. Keyra `npm run deploy`. Fyrst fer vefurinn á workers.dev-slóð til prófunar, síðan er heimurbjarkar.is tengt sem custom domain.

## Annað sem bíður

- Myndir af Björk. Hún sendir skrárnar sjálf, því ekki er hægt að sækja þær af Facebook.
- Björk fer yfir texta um persónuvernd á `/admin/pages`.
- Enginn tölvupóstur er á léninu og engin WordPress-uppsetning, svo hvorugt þarf að flytja.
- Handvirk aðgengisprófun með skjálesurum (NVDA, VoiceOver) og notendum.
