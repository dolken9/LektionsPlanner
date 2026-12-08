import { NextResponse } from "next/server";
import { fetchSyllabus } from "@/lib/skolverket";

export async function GET(_req: Request, ctx: RouteContext<"/api/skolverket/[code]">) {
  const { code } = await ctx.params;
  const syllabus = await fetchSyllabus(code.toUpperCase());
  if (!syllabus) {
    return NextResponse.json({ error: "Kunde inte hämta kursplanen från Skolverket just nu." }, { status: 502 });
  }
  return NextResponse.json(syllabus, {
    headers: { "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=604800" },
  });
}
