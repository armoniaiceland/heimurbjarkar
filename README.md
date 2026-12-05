# Heimur Bjarkar

Alþjóðleg upplýsingaveita um aðgengi fyrir alla: heimurbjarkar.is.

## Tækni

- **Hono** (TypeScript, JSX á þjóni) keyrir á **Cloudflare Workers**. Síðurnar eru HTML frá þjóni og nota ekkert JavaScript í vafranum.
- **Cloudflare D1** (SQLite) geymir gögnin. Gagnagrunnurinn er staðlaður og hægt er að flytja hann út með `npm run db:export`.
- **Cloudflare R2** geymir myndir. Innsendar myndir (`submissions/`) eru lokaðar. Aðeins myndir undir `public/` birtast á vefnum.
- **Resend** sendir tölvupósttilkynningu um nýjar innsendingar. Það er valfrjálst.

## Uppbygging

| Slóð | Efni |
| --- | --- |
| `db/migrations/` | Gagnagrunnsskema og grunngögn: flokkar, 42 aðgengisþættir, lönd, borgir og fastar síður |
| `db/seed.sql` | Skálduð sýnigögn, aðeins fyrir staðbundna þróun |
| `src/index.tsx` | Opinberi vefurinn: forsíða, leit, staðir, ferðasögur, innsending, síður |
| `src/admin/` | Stjórnborð á `/admin` |
| `src/i18n/` | Orðabækur fyrir íslensku og ensku |
| `public/` | CSS og merki, bakað inn í Workerinn (`src/static.ts`) |

Þýddir textar eru geymdir sem JSON (`{"is": "...", "en": "..."}`). Svona er nýju tungumáli bætt við:

1. Búa til nýja orðabók, til dæmis `src/i18n/de.ts`.
2. Bæta tungumálinu við `LANGS` í `src/i18n/index.ts`.

Stjórnborðið sýnir þá sjálfkrafa reiti fyrir nýja tungumálið.

Aðgengisþættir eru gögn en ekki kóði. Nýjum þætti er bætt við með einni línu í `features`-töflunni.

## Staðbundin þróun

```bash
npm install
```

```bash
npm run db:migrate:local
```

```bash
npm run db:seed:local
```

```bash
npm run dev
```

Vefurinn keyrir á http://localhost:8787 og stjórnborðið á http://localhost:8787/admin. Lykilorðið er í `.dev.vars`, sem er ekki í git:

```
ADMIN_PASSWORD=breyta-mer
SESSION_SECRET=langur-handahofs-strengur
```

## Uppsetning í Cloudflare (í fyrsta sinn)

```bash
npx wrangler login
```

```bash
npx wrangler d1 create heimurbjarkar
```

Settu `database_id` úr svarinu inn í `wrangler.jsonc`.

```bash
npx wrangler r2 bucket create heimurbjarkar-media
```

```bash
npm run db:migrate:remote
```

```bash
npx wrangler secret put ADMIN_PASSWORD
```

```bash
npx wrangler secret put SESSION_SECRET
```

```bash
npm run deploy
```

Síðan þarf að:

- tengja lénið heimurbjarkar.is við workerinn (Workers > heimurbjarkar > Settings > Domains), og
- setja `NOTIFY_EMAIL` í `wrangler.jsonc` og `RESEND_API_KEY` sem leyndarmál ef senda á tölvupóst um nýjar innsendingar.

## Aðgengi

Vefurinn er smíðaður til að uppfylla WCAG 2.2 AA:

- merkingarbært HTML,
- tengill sem fer beint í efni,
- sýnilegur fókus,
- snertisvæði að minnsta kosti 44 px,
- villuyfirlit á eyðublöðum,
- `lang`-eigindi á efni sem er aðeins til á öðru tungumáli.

Hver síða er prófuð sjálfvirkt með axe-core, en handvirk prófun með skjálesurum og notendum er enn eftir.
