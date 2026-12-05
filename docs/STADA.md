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

- Tengja heimurbjarkar.is sem custom domain í mælaborðinu: Workers & Pages → heimurbjarkar → Settings → Domains & Routes → Add → Custom domain.
- Breyta útliti í anda curbfreewithcorylee.com og svipaðra vefja (ósk frá 5. desember).

## Annað sem bíður

- Myndir af Björk. Hún sendir skrárnar sjálf, því ekki er hægt að sækja þær af Facebook.
- Björk fer yfir texta um persónuvernd á `/admin/pages`.
- Enginn tölvupóstur er á léninu og engin WordPress-uppsetning, svo hvorugt þarf að flytja.
- Handvirk aðgengisprófun með skjálesurum (NVDA, VoiceOver) og notendum.
