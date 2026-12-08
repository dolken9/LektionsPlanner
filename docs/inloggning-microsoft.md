# Slå på inloggning med Microsoft

> **Status:** avstängd tills vidare. Knappen visas först när miljövariabeln
> `NEXT_PUBLIC_ENABLE_MICROSOFT_LOGIN=true` är satt (lokalt i `.env.local`, på Vercel under Environment Variables).
> För att lärare med skolkonton ska kunna logga in utan att skolans IT godkänner appen kräver Microsoft
> numera *publisher verification* via Microsoft Partner Network.

Inloggningen med Microsoft bygger på OAuth. Det betyder att Microsoft kontrollerar vem
användaren är och sedan skickar tillbaka hen till Lektionsplaneraren. För att det ska fungera
behöver Microsoft känna till appen (steg 1) och Supabase behöver nycklarna från Microsoft (steg 2).
Det tar ungefär 10 minuter. Ingen kod behöver ändras.

## Steg 1: Registrera appen hos Microsoft (Azure)

1. Gå till <https://portal.azure.com> och logga in med ditt Microsoft-konto.
   (Ett vanligt privatkonto går bra. Har du inget Azure-konto kan du skapa ett gratis.)
2. Sök efter **App registrations** (Appregistreringar) i sökfältet högst upp och öppna det.
3. Klicka på **New registration** och fyll i:
   - **Name:** `Lektionsplaneraren`
   - **Supported account types:** välj
     *Accounts in any organizational directory and personal Microsoft accounts*.
     Då kan både lärare med skolkonto (t.ex. Office 365 från kommunen) och privata konton logga in.
   - **Redirect URI:** välj **Web** och klistra in exakt:
     `https://mmfrcqgifptttmpeqkyq.supabase.co/auth/v1/callback`
4. Klicka **Register**.
5. På översiktssidan som öppnas: kopiera **Application (client) ID**. Det är ditt *Client ID*.
6. Gå till **Certificates & secrets** i vänstermenyn → **Client secrets** → **New client secret**.
   Skriv t.ex. `Supabase` som beskrivning och välj giltighetstid (max 24 månader).
7. Kopiera **Value** direkt (inte "Secret ID"). Värdet visas bara en gång. Det är din *Client Secret*.

> Påminnelse: hemligheten slutar gälla efter den tid du valde. Skapa en ny och byt i Supabase innan dess.

## Steg 2: Lägg in nycklarna i Supabase

1. Öppna Supabase-projektet **LektionsplanerarenDB** på <https://supabase.com/dashboard>.
2. Gå till **Authentication** → **Sign In / Providers** → **Azure**.
3. Slå på **Enable Sign in with Azure** och fyll i:
   - **Application (client) ID:** värdet från steg 1.5
   - **Secret Value:** värdet från steg 1.7
   - **Azure Tenant URL:** lämna tomt (då fungerar alla Microsoft-konton)
4. Spara.

## Steg 3: Tala om var sajten ligger

Supabase skickar bara tillbaka användare till adresser som du har godkänt.

1. Gå till **Authentication** → **URL Configuration**.
2. **Site URL:** sajtens adress, t.ex. `https://lektionsplaneraren.vercel.app`
   (under utveckling: `http://localhost:3000`).
3. Under **Redirect URLs**, lägg till:
   - `http://localhost:3000/**`
   - `https://<din-sajt>/**`
4. Spara.

Sätt till sist `NEXT_PUBLIC_ENABLE_MICROSOFT_LOGIN=true` och publicera om. Då visas knappen **Fortsätt med Microsoft** på inloggningssidan.

## Om något strular

| Det här händer | Gör så här |
| --- | --- |
| "Unsupported provider: provider is not enabled" | Steg 2 är inte sparat, eller Azure är inte påslaget. |
| Microsoft säger att redirect URI inte matchar | Kontrollera att adressen i steg 1.3 är exakt rätt (https, inget snedstreck på slutet). |
| Man hamnar på fel sida efter inloggning | Lägg till sajtens adress under Redirect URLs (steg 3). |
| Skolkontot nekas | Skolans IT-avdelning kan behöva godkänna appen ("admin consent") i sin Microsoft-miljö. |
