"use client";

import { useEffect, useMemo, useState } from "react";
import { BookOpenCheck, Check, ExternalLink, LibraryBig, Loader2 } from "lucide-react";
import type { Syllabus } from "@/lib/skolverket";
import type { CentralContentRef, CriteriaRef, GradeSpan } from "@/lib/constants";
import { cn } from "@/components/ui";

function yearMatches(year: string, span: GradeSpan | null) {
  if (!span) return true;
  const [lo, hi] = span === "F-3" ? [0, 3] : span === "4-6" ? [4, 6] : [7, 9];
  const nums = year.split(/[-–]/).map((n) => Number(n.trim())).filter((n) => !Number.isNaN(n));
  if (!nums.length) return true;
  return nums[0] <= hi && nums[nums.length - 1] >= lo;
}

const cache = new Map<string, Syllabus>();

export function useSyllabus(code: string | null | undefined) {
  const [result, setResult] = useState<{ code: string; data?: Syllabus; error?: string } | null>(null);

  useEffect(() => {
    if (!code || cache.has(code)) return;
    let cancelled = false;
    fetch(`/api/skolverket/${code}`)
      .then(async (r) => {
        if (!r.ok) throw new Error("Fel");
        return r.json() as Promise<Syllabus>;
      })
      .then((s) => {
        cache.set(code, s);
        if (!cancelled) setResult({ code, data: s });
      })
      .catch(() => {
        if (!cancelled) setResult({ code, error: "Kunde inte hämta kursplanen från Skolverket just nu." });
      });
    return () => {
      cancelled = true;
    };
  }, [code]);

  const current = result?.code === code ? result : null;
  const data = code ? (cache.get(code) ?? current?.data ?? null) : null;
  const error = current?.error ?? null;
  return { data, error, loading: Boolean(code && !data && !error) };
}

type Tab = "content" | "criteria" | "purpose";

export function SyllabusPicker({
  code,
  span,
  initialContent = [],
  initialCriteria = [],
}: {
  code: string | null | undefined;
  span: GradeSpan | null;
  initialContent?: CentralContentRef[];
  initialCriteria?: CriteriaRef[];
}) {
  const { data, error, loading } = useSyllabus(code);
  const [tab, setTab] = useState<Tab>("content");
  const [content, setContent] = useState<CentralContentRef[]>(initialContent);
  const [criteria, setCriteria] = useState<CriteriaRef[]>(initialCriteria);

  const years = useMemo(() => (data?.centralContents ?? []).filter((c) => yearMatches(c.year, span)), [data, span]);
  const critYears = useMemo(() => {
    const all = data?.criteria ?? [];
    const matching = all.filter((c) => yearMatches(c.year, span));
    return matching.length ? matching : all;
  }, [data, span]);

  const hasContent = (section: string, text: string) => content.some((c) => c.section === section && c.text === text);
  const toggleContent = (section: string, text: string) =>
    setContent((cur) =>
      hasContent(section, text) ? cur.filter((c) => !(c.section === section && c.text === text)) : [...cur, { section, text }],
    );
  const hasCrit = (year: string, index: number) => criteria.some((c) => c.year === year && c.index === index);
  const toggleCrit = (ref: CriteriaRef) =>
    setCriteria((cur) =>
      hasCrit(ref.year, ref.index) ? cur.filter((c) => !(c.year === ref.year && c.index === ref.index)) : [...cur, ref],
    );

  const hidden = (
    <>
      <input type="hidden" name="central_content" value={JSON.stringify(content)} />
      <input type="hidden" name="grading_criteria" value={JSON.stringify(criteria)} />
    </>
  );

  if (!code) {
    return (
      <div className="rounded-xl bg-slate-50 dark:bg-slate-800/40 p-5 text-sm text-slate-500 dark:text-slate-400 ring-1 ring-inset ring-slate-200 dark:ring-slate-800">
        {hidden}
        <div className="flex items-center gap-2 font-medium text-slate-700 dark:text-slate-300">
          <LibraryBig className="size-4" /> Kursplan från Skolverket
        </div>
        <p className="mt-1">Välj ett ämne ovan så visas centralt innehåll och betygskriterier här.</p>
      </div>
    );
  }

  const tabs: { id: Tab; label: string; count?: number }[] = [
    { id: "content", label: "Centralt innehåll", count: content.length },
    { id: "criteria", label: "Betygskriterier", count: criteria.length },
    { id: "purpose", label: "Syfte" },
  ];

  return (
    <div className="overflow-hidden rounded-xl ring-1 ring-slate-200 dark:ring-slate-800">
      {hidden}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 px-4 py-3">
        <div className="flex items-center gap-2 text-sm font-medium text-slate-700 dark:text-slate-300">
          <LibraryBig className="size-4 text-indigo-600 dark:text-indigo-400" />
          {data ? `Kursplan i ${data.name.toLowerCase()}` : "Kursplan"}
          {span && <span className="text-slate-400 dark:text-slate-500">· {span.replace("-", "–")}</span>}
        </div>
        <div className="flex gap-1 rounded-lg bg-white dark:bg-slate-900 p-1 ring-1 ring-slate-200 dark:ring-slate-800">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={cn(
                "rounded-md px-2.5 py-1 text-xs font-medium transition",
                tab === t.id ? "bg-indigo-600 text-white" : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800",
              )}
            >
              {t.label}
              {t.count ? <span className="ml-1 opacity-80">({t.count})</span> : null}
            </button>
          ))}
        </div>
      </div>

      <div className="max-h-[28rem] overflow-y-auto p-4 text-sm">
        {loading && (
          <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400">
            <Loader2 className="size-4 animate-spin" /> Hämtar från Skolverket…
          </div>
        )}
        {error && <p className="text-rose-700 dark:text-rose-300">{error}</p>}

        {data && tab === "content" && (
          <div className="space-y-5">
            <p className="text-xs text-slate-500 dark:text-slate-400">Klicka på det centrala innehåll som planeringen tar upp.</p>
            {years.map((y) => (
              <div key={y.year}>
                <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400 dark:text-slate-500">{y.title}</div>
                <div className="space-y-4">
                  {y.sections.map((s) => (
                    <div key={s.heading}>
                      <div className="mb-1.5 font-medium text-slate-800 dark:text-slate-200">{s.heading}</div>
                      <ul className="space-y-1">
                        {s.items.map((item) => {
                          const on = hasContent(s.heading, item);
                          return (
                            <li key={item}>
                              <button
                                type="button"
                                onClick={() => toggleContent(s.heading, item)}
                                className={cn(
                                  "flex w-full items-start gap-2.5 rounded-lg px-2.5 py-2 text-left transition",
                                  on ? "bg-indigo-50 dark:bg-indigo-500/15 text-indigo-900 dark:text-indigo-200 ring-1 ring-indigo-200 dark:ring-indigo-500/30" : "hover:bg-slate-50 dark:hover:bg-slate-800/40",
                                )}
                              >
                                <span
                                  className={cn(
                                    "mt-0.5 grid size-4 shrink-0 place-items-center rounded border",
                                    on ? "border-indigo-600 bg-indigo-600 text-white" : "border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900",
                                  )}
                                >
                                  {on && <Check className="size-3" />}
                                </span>
                                <span>{item}</span>
                              </button>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  ))}
                </div>
              </div>
            ))}
            {years.length === 0 && <p className="text-slate-500 dark:text-slate-400">Inget centralt innehåll hittades för stadiet.</p>}
          </div>
        )}

        {data && tab === "criteria" && (
          <div className="space-y-6">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Varje rad är en förmåga. Klicka på en rad för att koppla den – E, C och A visas sida vid sida.
            </p>
            {critYears.map((y) => {
              const levels = y.grades.filter((g) => ["G", "E", "C", "A"].includes(g.grade));
              const rows = Math.max(0, ...levels.map((g) => g.paragraphs.length));
              return (
                <div key={y.year}>
                  <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400 dark:text-slate-500">
                    {levels[0]?.grade === "G" ? `Godtagbara kunskaper i slutet av åk ${y.year}` : `Betygskriterier i slutet av åk ${y.year}`}
                  </div>
                  <div className="space-y-2">
                    {Array.from({ length: rows }, (_, i) => {
                      const on = hasCrit(y.year, i);
                      const ref: CriteriaRef = { year: y.year, index: i };
                      for (const g of levels) {
                        const k = (g.grade === "G" ? "E" : g.grade) as "E" | "C" | "A";
                        ref[k] = g.paragraphs[i];
                      }
                      return (
                        <button
                          type="button"
                          key={i}
                          onClick={() => toggleCrit(ref)}
                          className={cn(
                            "grid w-full gap-3 rounded-lg p-3 text-left ring-1 transition",
                            levels.length > 1 ? "md:grid-cols-3" : "",
                            on ? "bg-indigo-50 dark:bg-indigo-500/15 ring-indigo-300 dark:ring-indigo-500/50" : "ring-slate-200 dark:ring-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/40",
                          )}
                        >
                          {levels.map((g) => (
                            <div key={g.grade}>
                              {g.grade !== "G" && (
                                <div className={cn("mb-1 text-xs font-semibold", on ? "text-indigo-700 dark:text-indigo-300" : "text-slate-500 dark:text-slate-400")}>
                                  {g.grade}
                                </div>
                              )}
                              <div
                                className="prose-sv text-[13px] leading-relaxed text-slate-700 dark:text-slate-300 [&_p]:mb-0"
                                dangerouslySetInnerHTML={{ __html: g.paragraphs[i] ?? "" }}
                              />
                            </div>
                          ))}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {data && tab === "purpose" && (
          <div className="prose-sv text-slate-700 dark:text-slate-300" dangerouslySetInnerHTML={{ __html: data.purposeHtml }} />
        )}
      </div>
      {data && (
        <div className="flex items-center justify-between border-t border-slate-100 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/30 px-4 py-2 text-xs text-slate-500 dark:text-slate-400">
          <span className="flex items-center gap-1.5">
            <BookOpenCheck className="size-3.5" /> Källa: Skolverket
          </span>
          <a href={`/kursplaner/${data.code}${span ? `?stadium=${span}` : ""}`} target="_blank" className="inline-flex items-center gap-1 hover:text-indigo-600 dark:hover:text-indigo-400">
            Öppna hela kursplanen <ExternalLink className="size-3" />
          </a>
        </div>
      )}
    </div>
  );
}
