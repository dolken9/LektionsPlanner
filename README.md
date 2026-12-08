# Lektionsplaneraren

En webbapp för lärare i grundskolan (F–3, 4–6 och 7–9) som vill planera undervisningen med överblick:

- **Block** – läsårets stora linjer, kan sträcka sig över flera terminer.
- **Områdesplaneringar** – arbetsområden med tidsram, mål och bedömning. Kan ingå i ett block eller vara fristående.
- **Lektioner** – planeras vecka för vecka och kopplas till en områdesplanering.
- **Skolverket inbyggt** – centralt innehåll, betygskriterier och syfte hämtas från Skolverkets öppna
  Syllabus-API och kan kopplas till planeringar med ett klick.
- **Inloggning** med e-post och lösenord (Supabase Auth). Microsoft-inloggning finns färdigbyggd men är avstängd tills vidare. Varje lärare ser bara sina egna planeringar (Row Level Security).

## Teknik

- [Next.js 16](https://nextjs.org) (App Router, Server Actions) + TypeScript
- [Tailwind CSS 4](https://tailwindcss.com) och [Lucide](https://lucide.dev)-ikoner
- [Supabase](https://supabase.com) – Postgres, Auth och RLS

## Kom igång lokalt

```bash
npm install
cp .env.example .env.local   # fyll i värdena om de skiljer sig
npm run dev                  # http://localhost:3000
```

## Databasen

Schemat finns i [`supabase/migrations`](supabase/migrations) och är redan applicerat på Supabase-projektet.

| Tabell | Innehåll |
| --- | --- |
| `profiles` | Lärarens namn, skola och stadier (skapas automatiskt vid registrering) |
| `subjects` | Ämnen läraren undervisar i, kopplade till Skolverkets ämneskod och ett stadium |
| `blocks` | Blockplaneringar med start- och slutdatum |
| `area_plans` | Områdesplaneringar (valfritt kopplade till ett block) |
| `lessons` | Lektioner (kopplade till en områdesplanering) |

Alla tabeller har RLS: en lärare kan bara läsa och ändra rader där `user_id` är hens eget id, och kan bara koppla till sina egna ämnen, block och områden.

## Inloggning med Microsoft (avstängd tills vidare)

Knappen visas inte förrän miljövariabeln `NEXT_PUBLIC_ENABLE_MICROSOFT_LOGIN=true` är satt. Microsoft kräver numera publisher verification (via Microsoft Partner Network) för att konton från andra organisationer, t.ex. skolkonton, ska kunna logga in utan att deras IT-avdelning godkänner appen. När det är på plats: följ [docs/inloggning-microsoft.md](docs/inloggning-microsoft.md) och sätt variabeln till `true`.

## Publicera (Vercel)

1. Importera repot på <https://vercel.com/new>.
2. Lägg in miljövariablerna från `.env.example` och sätt `NEXT_PUBLIC_SITE_URL` till sajtens adress.
3. Lägg till sajtens adress under *Authentication → URL Configuration* i Supabase (se guiden ovan).
