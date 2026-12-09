"use server";

import { requireUser } from "@/lib/supabase/server";
import { getLessonExport, parseExportOptions, type ExportFile, type LessonExport } from "@/lib/lesson-export";
import { renderLessonPdf } from "@/lib/lesson-pdf";
import { formatBytes } from "@/lib/attachments";

export type EmailResult = { ok?: true; error?: string; sentTo?: string[] };

const EMAIL_RE = /^[^\s@<>,;]+@[^\s@<>,;]+\.[^\s@<>,;]+$/;

function esc(s: string) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function filesHtml(files: ExportFile[]) {
  return files
    .map(
      (f) =>
        `<li>${f.url ? `<a href="${esc(f.url)}">${esc(f.name)}</a>` : esc(f.name)} <span style="color:#64748b">(${formatBytes(f.size)})</span>${
          f.downloadUrl ? ` · <a href="${esc(f.downloadUrl)}" style="color:#64748b">Ladda ned</a>` : ""
        }</li>`,
    )
    .join("");
}

/** Mejlets text: lärarens meddelande, en kort sammanfattning och klickbara länkar till filerna. PDF:en bifogas. */
function emailHtml(data: LessonExport, message: string, sender: string) {
  const files = [...data.main, ...data.fields].flatMap((f) => f.files.map((file) => ({ ...file, where: f.title })));
  const all = [...files, ...data.areaFiles];
  return `<!doctype html><html lang="sv"><body style="margin:0;padding:24px;background:#f1f5f9;font-family:Segoe UI,Helvetica,Arial,sans-serif;color:#0f172a">
<div style="max-width:560px;margin:0 auto;background:#fff;border-radius:12px;padding:28px;border:1px solid #e2e8f0">
${message ? `<p style="white-space:pre-wrap;font-size:15px;line-height:1.5;margin:0 0 20px">${esc(message)}</p>` : ""}
<div style="border-bottom:2px solid #0f172a;padding-bottom:10px;margin-bottom:14px">
<div style="font-size:11px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;color:#64748b">${esc(data.kicker)}</div>
<div style="font-size:22px;font-weight:700;margin-top:2px">${esc(data.title)}</div>
<div style="font-size:13px;color:#475569;margin-top:4px">${esc(data.meta.join(" · "))}</div>
</div>
<p style="font-size:14px;margin:0 0 12px">Hela lektionsplaneringen finns i den bifogade PDF:en.</p>
${
  all.length
    ? `<div style="font-size:11px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;color:#64748b;margin-top:18px">Filer</div>
<ul style="font-size:14px;line-height:1.6;padding-left:20px;margin:6px 0 0">${filesHtml(all)}</ul>`
    : ""
}
<p style="font-size:12px;color:#94a3b8;margin:24px 0 0">Skickat av ${esc(sender)} via LektionsPlanner. Svara på mejlet för att svara ${esc(sender)}.</p>
</div></body></html>`;
}

/**
 * Mejlar en lektion med PDF:en bifogad, via Resend (https://resend.com).
 * Kräver miljövariablerna RESEND_API_KEY och MAIL_FROM. Utan dem används "Öppna i mitt mejlprogram" i stället.
 */
export async function emailLesson(id: string, input: { to: string; message: string; options: string }): Promise<EmailResult> {
  const { supabase, user } = await requireUser();
  const key = process.env.RESEND_API_KEY;
  if (!key) return { error: "Mejl direkt från appen är inte påslaget. Använd ”Öppna i mitt mejlprogram”." };

  const to = [...new Set(input.to.split(/[\s,;]+/).map((s) => s.trim().toLowerCase()).filter(Boolean))];
  if (!to.length) return { error: "Skriv minst en mejladress." };
  if (to.length > 10) return { error: "Du kan skicka till högst 10 adresser åt gången." };
  const bad = to.filter((t) => !EMAIL_RE.test(t));
  if (bad.length) return { error: `Kontrollera adressen: ${bad.join(", ")}` };

  const data = await getLessonExport(id, parseExportOptions(input.options));
  if (!data) return { error: "Lektionen finns inte." };
  const pdf = await renderLessonPdf(data);

  const { data: profile } = await supabase.from("profiles").select("full_name").maybeSingle();
  const name = (profile as { full_name?: string | null } | null)?.full_name?.trim() || user.email || "En lärare";
  const from = process.env.MAIL_FROM || "LektionsPlanner <onboarding@resend.dev>";
  const fromAddress = from.match(/<([^>]+)>/)?.[1] ?? from;
  const message = input.message.slice(0, 5000).trim();

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      // Avsändarnamnet visar vem som skickat, svar går till läraren.
      from: `${name.replace(/[<>"]/g, "")} via LektionsPlanner <${fromAddress}>`,
      to,
      reply_to: user.email ? [user.email] : undefined,
      subject: `Lektion: ${data.title}`,
      html: emailHtml(data, message, name),
      attachments: [{ filename: `${data.fileName}.pdf`, content: pdf.toString("base64") }],
    }),
  });
  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as { message?: string } | null;
    console.error("Resend", res.status, body);
    if (res.status === 403) {
      return { error: "Mejltjänsten tillåter inte den här mottagaren än (avsändardomänen behöver verifieras i Resend)." };
    }
    return { error: "Kunde inte skicka mejlet just nu. Försök igen, eller använd ”Öppna i mitt mejlprogram”." };
  }
  return { ok: true, sentTo: to };
}
