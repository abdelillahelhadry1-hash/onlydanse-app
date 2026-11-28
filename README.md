# OnlyDanse

Find dance events, classes, socials and festivals in your city.

Next.js 14 (App Router) + Tailwind + Supabase.

## Develop

```bash
cp .env.example .env.local   # fill in your Supabase keys
npm install
npm run dev
```

## How it fits together

- `app/page.tsx` — homepage: detects the visitor's city (Vercel geo headers, ipapi.co fallback) and shows real events.
- `app/api/events` + `lib/events.ts` — one shared events query used by pages and the API.
- `app/api/taxonomy` — styles and event types served from the database (nothing hardcoded in the UI).
- `app/api/ip-autofill` — city suggestion from the visitor's IP, matched to the cities table.
- `app/api/ingest` — event pipeline: fetches pages listed in the `event_sources` table, reads schema.org Event (JSON-LD) data, and upserts events. Vercel cron calls it daily (`vercel.json`). It only reads public structured data; it does not scrape Facebook or Instagram.
- `supabase/migrations/` — RLS hardening (all tables locked down, public read-only where needed) and seed data (styles, event types, cities).

## Required env vars

See `.env.example`. `CRON_SECRET` is required for the ingestion route:
set it in Vercel project settings; Vercel cron then authenticates automatically.
