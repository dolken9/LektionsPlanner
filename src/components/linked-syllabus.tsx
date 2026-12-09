import type { CentralContentRef, CriteriaRef } from "@/lib/constants";
import type { Json } from "@/lib/database.types";

/** Visar kopplat centralt innehåll och betygskriterier (sparat från Skolverket). */
export function LinkedSyllabus({ content, criteria }: { content: Json; criteria: Json }) {
  const cc = (Array.isArray(content) ? content : []) as unknown as CentralContentRef[];
  const cr = (Array.isArray(criteria) ? criteria : []) as unknown as CriteriaRef[];
  if (!cc.length && !cr.length) {
    return <p className="text-sm text-slate-400 dark:text-slate-500">Inget kopplat ännu. Redigera för att koppla centralt innehåll och betygskriterier.</p>;
  }
  const sections = new Map<string, string[]>();
  for (const c of cc) sections.set(c.section, [...(sections.get(c.section) ?? []), c.text]);

  return (
    <div className="space-y-6">
      {cc.length > 0 && (
        <div>
          <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400 dark:text-slate-500">Centralt innehåll</h3>
          <div className="space-y-3">
            {[...sections.entries()].map(([section, items]) => (
              <div key={section}>
                <div className="text-sm font-medium text-slate-800 dark:text-slate-200">{section}</div>
                <ul className="mt-1 space-y-1">
                  {items.map((t) => (
                    <li key={t} className="flex gap-2 text-sm text-slate-600 dark:text-slate-400">
                      <span className="mt-2 size-1.5 shrink-0 rounded-full bg-accent-400" />
                      {t}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      )}
      {cr.length > 0 && (
        <div>
          <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400 dark:text-slate-500">Betygskriterier</h3>
          <div className="space-y-2">
            {cr.map((c) => {
              const levels = (["E", "C", "A"] as const).filter((k) => c[k]);
              return (
                <div key={`${c.year}-${c.index}`} className={`grid gap-3 rounded-lg bg-slate-50 dark:bg-slate-800/40 p-3 ring-1 ring-slate-200 dark:ring-slate-800 ${levels.length > 1 ? "md:grid-cols-3" : ""}`}>
                  {levels.map((k) => (
                    <div key={k}>
                      {levels.length > 1 && <div className="mb-1 text-xs font-semibold text-accent-700 dark:text-accent-300">{k}</div>}
                      <div className="prose-sv text-[13px] text-slate-700 dark:text-slate-300 [&_p]:mb-0" dangerouslySetInnerHTML={{ __html: c[k] ?? "" }} />
                    </div>
                  ))}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
