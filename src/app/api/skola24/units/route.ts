import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getUnits, normalizeHost, rateLimit, Skola24Error } from "@/lib/skola24";

/** Skolorna i en kommuns Skola24, t.ex. /api/skola24/units?host=goteborg.skola24.se */
export async function GET(req: NextRequest) {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) return NextResponse.json({ error: "Du behöver vara inloggad." }, { status: 401 });

  const host = normalizeHost(req.nextUrl.searchParams.get("host"));
  if (!host) return NextResponse.json({ error: "Skriv kommunens Skola24-adress, t.ex. goteborg.skola24.se." }, { status: 400 });
  if (!rateLimit(`units:${data.user.id}`, 20)) {
    return NextResponse.json({ error: "För många försök. Vänta en minut och försök igen." }, { status: 429 });
  }

  try {
    const units = await getUnits(host);
    return NextResponse.json({ host, units }, { headers: { "Cache-Control": "private, max-age=3600" } });
  } catch (e) {
    const message = e instanceof Skola24Error ? e.message : "Kunde inte hämta skolorna från Skola24.";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
