# LektionsPlanner

En webbapp för lärare i grundskolan (F–3, 4–6 och 7–9) som vill planera undervisningen med överblick:

- **Block** – läsårets stora linjer, kan sträcka sig över flera terminer.
- **Områdesplaneringar** – arbetsområden med tidsram, mål och bedömning. Kan ingå i ett block eller vara fristående.
- **Lektioner** – planeras vecka för vecka och kopplas till en områdesplanering.
- **Skolverket inbyggt** – centralt innehåll, betygskriterier och syfte hämtas från Skolverkets öppna
  Syllabus-API och kan kopplas till planeringar med ett klick.
- **Skapa schema** – läraren väljer kommun och skola i Skola24, öppnar klassernas scheman och klickar på sina egna lektioner för att bygga ett eget veckoschema. Passen syns i veckovyn, och ett klick skapar en lektion med datum, tid, ämne och klass ifyllda.
- **Filer i planeringarna** – ladda upp presentationer, arbetsblad, bilder, PDF:er och filmer till block, områden och lektioner. Filerna kan förhandsgranskas och visas i helskärm för klassen, och områdets filer syns i dess lektioner.
- **Utskrift** – en ren utskriftsvy för block, områdesplaneringar och lektioner, där läraren väljer vad som ska med. Filerna är klickbara länkar.
- **Ladda ner och mejla lektioner** – som PDF i samma stil som utskriften (eller Word för att kunna ändra). Filerna i PDF:en går att klicka på för att öppna eller ladda ner dem (länkarna gäller ett år). Mejl skickas direkt från appen om Resend är inställt (se nedan), annars öppnas lärarens eget mejlprogram med PDF:en.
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
| `profiles` | Lärarens namn, skola, stadier och Skola24-koppling (skapas automatiskt vid registrering) |
| `subjects` | Ämnen läraren undervisar i, kopplade till Skolverkets ämneskod och ett stadium |
| `blocks` | Blockplaneringar med start- och slutdatum |
| `area_plans` | Områdesplaneringar (valfritt kopplade till ett block) |
| `lessons` | Lektioner (kopplade till en områdesplanering) |
| `attachments` | Filer som laddats upp till block, områdesplaneringar och lektioner (själva filerna ligger i Storage-hinken `attachments`) |
| `schedule_slots` | Lärarens eget veckoschema (dag, tid, ämne, klass), byggt från klassernas scheman i Skola24 |

Alla tabeller har RLS: en lärare kan bara läsa och ändra rader där `user_id` är hens eget id, och kan bara koppla till sina egna ämnen, block och områden.

## Schema från Skola24

Skola24 har inget publikt API. Appen anropar samma interna tjänster som deras webbschema (`web.skola24.se/api/...`), från servern (`src/lib/skola24.ts`), med cache i minnet och en gräns för hur ofta en lärare kan hämta. Appen hämtar klassscheman (inte lärarscheman, som många kommuner har stängt av). Skola24 kan ändra anropen utan förvarning. Då visar *Skapa schema* ett meddelande. Det schema läraren redan sparat ligger i databasen och fungerar ändå.

## Inloggning med Microsoft (avstängd tills vidare)

Knappen visas inte förrän miljövariabeln `NEXT_PUBLIC_ENABLE_MICROSOFT_LOGIN=true` är satt. Microsoft kräver numera publisher verification (via Microsoft Partner Network) för att konton från andra organisationer, t.ex. skolkonton, ska kunna logga in utan att deras IT-avdelning godkänner appen. När det är på plats: följ [docs/inloggning-microsoft.md](docs/inloggning-microsoft.md) och sätt variabeln till `true`.

## Mejla lektioner (valfritt)

Utan inställningar fungerar *Mejla → Öppna i mitt mejlprogram*: på Windows, Mac och mobil läggs PDF:en direkt i ett nytt mejl via dela-menyn, annars laddas den ner och ett nytt mejl öppnas.

För att skicka direkt från appen: skapa ett konto på [Resend](https://resend.com), verifiera en domän som avsändare och lägg in `RESEND_API_KEY` och `MAIL_FROM` i miljövariablerna. Svar på mejlen går till läraren som skickade.

## Publicera (Vercel)

1. Importera repot på <https://vercel.com/new>.
2. Lägg in miljövariablerna från `.env.example` och sätt `NEXT_PUBLIC_SITE_URL` till sajtens adress.
3. Lägg till sajtens adress under *Authentication → URL Configuration* i Supabase (se guiden ovan).
