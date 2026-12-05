# Staða verkefnisins

Síðast uppfært 5. desember 2026.

## Lokið

- Fyrsta útgáfa (A) er smíðuð: opinber vefur á íslensku og ensku, leit, staðir, ferðasögur, innsendingar og stjórnborð á `/admin`.
- Prófað staðbundið. axe-core fann engar villur, og allt ferlið frá innsendingu til birtingar virkar.

## Uppsetning í Cloudflare (5. desember 2026)

Vefurinn er kominn í **Heimur Bjarkar**-aðganginn (Account ID `7595e033c526c45dbfdcc9c2492fbbfe`) og keyrir á https://heimurbjarkar.heimur-bjarkar.workers.dev.

- D1: `heimurbjarkar` (`151c5100-c817-493c-8a2a-206cea174303`, WEUR). Migrations 0001–0002 keyrðar. `seed.sql` var ekki keyrt.
- R2: `heimurbjarkar-media`.
- Leyndarmálin `ADMIN_PASSWORD` og `SESSION_SECRET` eru sett. Lykilorðið fékk Stefán sérstaklega.
- `styles.css` og `favicon.svg` eru bakaðar inn í Workerinn (`src/static.ts`) en ekki settar upp sem Workers Assets. Upphleðsla Assets notar einnota lykil í Authorization-hausnum, sem proxy-þjónninn í Claude-umhverfinu skrifar yfir (401).

**Ekki nota Cloudflare-tenginguna (MCP) í Claude.** Hún bendir á Armonia. Notaður er Account API token (`claude-heimurbjarkar`, byrjar á `cfat_`), vistaður sem network secret fyrir `api.cloudflare.com` í Heimurbjarkar-umhverfinu með Prefix `Bearer`. Wrangler: `CLOUDFLARE_API_TOKEN=dummy`. Lykilinn vantar réttindin Zone DNS og Workers Routes.

### Eftir

- heimurbjarkar.is er tengt sem custom domain (Stefán gerði það í mælaborðinu 5. desember).

## Nýtt útlit: persónulegt ferðablogg (5. desember 2026)

Vefnum var breytt að ósk Stefáns í anda curbfreewithcorylee.com, wheelchairtravel.org og simplyemma.co.uk. Útlitið er eigið, ekki eftirlíking.

- Forsíðan er ferðablogg Bjarkar: kynning með mynd af henni, stórar myndir af nýjustu sögunum, rist af sögum, hliðardálkur með „Um Björk“ og leit, „Hvert hef ég farið?“ eftir löndum og dökkur borði með hvatningu til að senda inn upplýsingar.
- Staðaleitin er óbreytt en er nú verkfæri undir „Leita að stöðum“.
- Ný síða fyrir áfangastaði (`/is/destinations`) og síun ferðasagna eftir landi (`/stories?country=ES`).
- Ný stjórnborðssíða **Forsíða og Björk** (`/admin/settings`): mynd af Björk, lýsing á myndinni, fyrirsögn og inngangstexti forsíðu, stutt kynning og tenglar á Instagram, Facebook og YouTube. Geymt í töflunni `settings` (migration 0003).
- Litir: dökkblágrænn (`#0b6170`), næturblár (`#0d2a31`), gulur (`#f4c95d`) og ryðrauður (`#8f3220`). Allir litapör standast WCAG AA. Fyrirsagnaletur er Barlow Condensed (sjálfhýst úr `@fontsource`).
- axe-core fann engar villur á opinberum síðum (tölva og sími) né á nýju stjórnborðssíðunni.

Textinn efst á forsíðunni og stutta kynningin eru drög sem Björk þarf að fara yfir og breyta á `/admin/settings`.

## Læsing á meðan vefurinn er í smíðum (5. desember 2026)

Vefurinn er **læstur**. Gestir á heimurbjarkar.is sjá aðeins síðuna „Í smíðum“ (á íslensku og ensku) með stuttri lýsingu, mynd af Björk ef hún er komin og tenglum á samfélagsmiðla. Síðan er merkt `noindex` og `robots.txt` bannar leitarvélum að skrá vefinn.

- Þau sem eru skráð inn í stjórnborðið sjá allan vefinn, með gulri forskoðunarlínu efst.
- Opnað og læst á `/admin/settings` (hnappurinn „Opna vefinn fyrir öllum“). Geymt sem `site_locked` í töflunni `settings` (migration 0004).
- Stjórnborðið, myndir (`/media/`), letur og stílsíða eru alltaf opin.

## Innskráning og tungumál (5. desember 2026)

- Lykilorði stjórnborðsins var breytt að ósk Stefáns. Hann þekkir það.
- **Lokun eftir rangar tilraunir:** 5 rangar tilraunir frá sama netbili (/24 fyrir IPv4, /64 fyrir IPv6) á 15 mínútum loka á það netbil í 15 mínútur. 30 rangar tilraunir alls á 15 mínútum loka á alla. Tilraunir eru geymdar í töflunni `login_attempts` (migration 0005) og eytt eftir sólarhring. Ef einhver læsist úti má hreinsa með `wrangler d1 execute heimurbjarkar --remote --command "DELETE FROM login_attempts"`.
- **Tungumál eftir landi:** Á heimurbjarkar.is (án /is eða /en) fá gestir á Íslandi íslensku, samkvæmt landi sem Cloudflare greinir. Aðrir fá íslensku ef vafrinn biður um hana, annars ensku. Bein slóð á /is eða /en ræður alltaf.

## Annað sem bíður

- Mynd af Björk fyrir forsíðuna (sett inn á `/admin/settings`) og fyrstu ferðasögurnar með myndum. Án þeirra er forsíðan hálftóm.
- Myndir af Björk. Hún sendir skrárnar sjálf, því ekki er hægt að sækja þær af Facebook.
- Björk fer yfir texta um persónuvernd á `/admin/pages`.
- Enginn tölvupóstur er á léninu og engin WordPress-uppsetning, svo hvorugt þarf að flytja.
- Handvirk aðgengisprófun með skjálesurum (NVDA, VoiceOver) og notendum.
