import type { ReactNode } from "react";
import type { Json } from "@/lib/database.types";
import type { CentralContentRef, CriteriaRef } from "@/lib/constants";
import { downloadUrl, formatBytes, type AttachmentView } from "@/lib/attachments";
import { cn } from "@/components/ui";

/** Sidhuvud på utskriften. */
export function PrintHeader({ kicker, title, meta }: { kicker: string; title: string; meta: (string | null | undefined | false)[] }) {
  const parts = meta.filter(Boolean) as string[];
  return (
    <header className="mb-6 border-b-2 border-slate-900 pb-4">
      <div className="text-xs font-semibold uppercase tracking-widest text-slate-500">{kicker}</div>
      <h1 className="mt-1 text-2xl font-bold leading-tight">{title}</h1>
      {parts.length > 0 && <p className="mt-1.5 text-sm text-slate-600">{parts.join(" · ")}</p>}
    </header>
  );
}

/** Ett avsnitt. Med `opt` kan läraren välja bort det i verktygsraden. */
export function PrintSection({ title, opt, children, className }: { title: string; opt?: string; children: ReactNode; className?: string }) {
  return (
    <section data-opt={opt} className={cn("mb-6 break-inside-avoid-page", className)}>
      <h2 className="mb-1.5 text-[11px] font-bold uppercase tracking-widest text-slate-500">{title}</h2>
      {children}
    </section>
  );
}

export function PrintText({ text, empty = "—" }: { text: string | null | undefined; empty?: string }) {
  if (!text) return <p className="text-sm text-slate-400">{empty}</p>;
  return <p className="whitespace-pre-wrap text-sm leading-relaxed">{text}</p>;
}

/** Visar text-avsnitt som har innehåll, i två spalter när det får plats. */
export function PrintFields({
  fields,
  opt,
}: {
  fields: { title: string; text: string | null | undefined; opt?: string; files?: AttachmentView[] }[];
  opt?: string;
}) {
  const shown = fields.filter((f) => f.text || f.files?.length);
  if (!shown.length) return null;
  return (
    <div data-opt={opt} className="grid gap-x-6 gap-y-3 sm:grid-cols-2 print:grid-cols-2">
      {shown.map((f) => (
        <div key={f.title} data-opt={f.opt} className={cn("break-inside-avoid", ((f.text?.length ?? 0) > 280 || (f.files?.length ?? 0) > 2) && "sm:col-span-2 print:col-span-2")}>
          <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">{f.title}</div>
          {f.text && <p className="whitespace-pre-wrap text-sm leading-relaxed">{f.text}</p>}
          {f.files && <PrintFileLinks files={f.files} />}
        </div>
      ))}
    </div>
  );
}

export function PrintSyllabus({ content, criteria, opt = "kursplan" }: { content: Json; criteria: Json; opt?: string }) {
  const cc = (Array.isArray(content) ? content : []) as unknown as CentralContentRef[];
  const cr = (Array.isArray(criteria) ? criteria : []) as unknown as CriteriaRef[];
  if (!cc.length && !cr.length) return null;
  const sections = new Map<string, string[]>();
  for (const c of cc) sections.set(c.section, [...(sections.get(c.section) ?? []), c.text]);
  return (
    <PrintSection title="Koppling till kursplanen" opt={opt}>
      {cc.length > 0 && (
        <div className="space-y-2">
          {[...sections.entries()].map(([section, items]) => (
            <div key={section} className="break-inside-avoid">
              <div className="text-sm font-semibold">{section}</div>
              <ul className="ml-5 list-disc text-sm leading-relaxed">
                {items.map((t) => <li key={t}>{t}</li>)}
              </ul>
            </div>
          ))}
        </div>
      )}
      {cr.length > 0 && (
        <div className="mt-3">
          <div className="mb-1 text-sm font-semibold">Betygskriterier</div>
          <table className="w-full border-collapse text-[12px] leading-snug">
            <tbody>
              {cr.map((c) => {
                const levels = (["E", "C", "A"] as const).filter((k) => c[k]);
                return (
                  <tr key={`${c.year}-${c.index}`} className="break-inside-avoid align-top">
                    {levels.map((k) => (
                      <td key={k} className="border border-slate-300 p-2">
                        {levels.length > 1 && <div className="mb-0.5 font-bold">{k}</div>}
                        <div className="prose-sv [&_p]:mb-0" dangerouslySetInnerHTML={{ __html: c[k] ?? "" }} />
                      </td>
                    ))}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </PrintSection>
  );
}

/**
 * Filer som klickbara länkar (öppna, eller ladda ner). Länkarna följer med när sidan sparas som PDF.
 * Med `opt` döljs listan när läraren väljer bort filer.
 */
export function PrintFileLinks({ files, opt = "filer" }: { files: AttachmentView[]; opt?: string }) {
  if (!files.length) return null;
  return (
    <ul data-opt={opt} className="mt-1 ml-5 list-disc text-sm">
      {files.map((f) => (
        <li key={f.id}>
          {f.url ? (
            <a href={f.url} target="_blank" rel="noopener noreferrer" className="text-sky-700 underline decoration-sky-300 underline-offset-2 hover:decoration-sky-700">
              {f.name}
            </a>
          ) : (
            f.name
          )}{" "}
          <span className="text-slate-500">({formatBytes(f.sizeBytes)})</span>
          {f.url && (
            <>
              <span className="text-slate-400"> · </span>
              <a href={downloadUrl(f)!} className="text-xs text-slate-500 underline underline-offset-2 hover:text-slate-800">Ladda ner</a>
            </>
          )}
        </li>
      ))}
    </ul>
  );
}

export function PrintFiles({ files, title = "Filer", opt = "filer" }: { files: AttachmentView[]; title?: string; opt?: string }) {
  if (!files.length) return null;
  return (
    <PrintSection title={title} opt={opt}>
      <PrintFileLinks files={files} opt={opt} />
    </PrintSection>
  );
}

export function PrintFooter() {
  return (
    <footer className="mt-10 border-t border-slate-200 pt-2 text-[10px] text-slate-400">
      Utskriven {new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Stockholm" })} från LektionsPlanner
    </footer>
  );
}
