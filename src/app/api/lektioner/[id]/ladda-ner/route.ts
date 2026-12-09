import { NextResponse, type NextRequest } from "next/server";
import { getLessonExport, parseExportOptions } from "@/lib/lesson-export";
import { renderLessonPdf } from "@/lib/lesson-pdf";
import { renderLessonDocx } from "@/lib/lesson-docx";

export const runtime = "nodejs";

/** Laddar ner en lektion som PDF (standard) eller Word: `?format=pdf|word&med=kursplan,filer`. */
export async function GET(req: NextRequest, ctx: RouteContext<"/api/lektioner/[id]/ladda-ner">) {
  const { id } = await ctx.params;
  const sp = req.nextUrl.searchParams;
  const data = await getLessonExport(id, parseExportOptions(sp.get("med")));
  if (!data) return NextResponse.json({ error: "Lektionen finns inte." }, { status: 404 });
  const word = sp.get("format") === "word";
  const buffer = word ? await renderLessonDocx(data) : await renderLessonPdf(data);
  const ext = word ? "docx" : "pdf";
  const name = `${data.fileName}.${ext}`;
  const ascii = name.normalize("NFKD").replace(/[^\x20-\x7e]/g, "").replace(/"/g, "");
  return new NextResponse(new Uint8Array(buffer), {
    headers: {
      "Content-Type": word ? "application/vnd.openxmlformats-officedocument.wordprocessingml.document" : "application/pdf",
      // `?visa=1` öppnar PDF:en i webbläsaren i stället för att ladda ner den.
      "Content-Disposition": `${sp.get("visa") ? "inline" : "attachment"}; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(name)}`,
      "Cache-Control": "private, no-store",
    },
  });
}
