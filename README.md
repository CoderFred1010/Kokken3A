# Køkken 3A

Hjemmeside for fælleskøkkenet: regler, køleskab/fryser, affaldssortering og kalender med køkkenmøder. Siden er på dansk og engelsk og hostes gratis på Cloudflare (Workers + D1).

## Ret indhold
Alt tekstindhold ligger i **`public/content.js`** (regler, hyldefordeling, affald og alle knaptekster) på både dansk og engelsk. Ret filen og push, så er siden opdateret.

## Kør lokalt
```bash
npm run db:init:local   # første gang: opretter tabellen lokalt
npx wrangler dev        # åbn http://localhost:8787 – lokal køkkenkode står i .dev.vars
```

## Første gang online
```bash
npx wrangler login                       # log ind på Cloudflare i browseren
npx wrangler d1 create kokken3a          # kopiér database_id ind i wrangler.jsonc
npm run db:init:remote                   # opret tabellen online
npm run db:seed:remote                   # læg kendte møder ind (seed.sql)
npx wrangler secret put KITCHEN_CODE     # vælg køkkenkoden
npm run deploy                           # siden ligger nu på kokken3a.<konto>.workers.dev
```
Valgfrit: Cloudflare-dashboard → Workers → kokken3a → Settings → Builds → forbind GitHub-repoet, så udgives siden automatisk ved hvert push.

## API
| Metode | Sti | Kode? |
|---|---|---|
| GET | `/api/meetings` | nej |
| POST | `/api/meetings` `{date, time, title, note}` | ja (`x-kitchen-code`) |
| DELETE | `/api/meetings/:id` | ja |
| GET | `/api/kalender.ics` (abonnement) | nej |
