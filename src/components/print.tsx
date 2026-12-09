"use client";

import { useLayoutEffect, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Check, Plus, Printer } from "lucide-react";
import { Button, cn } from "@/components/ui";
import { DownloadMenu, EmailButton } from "@/components/lesson-export";

export type PrintOption = { key: string; label: string; on?: boolean };
/** Ett färdigt urval, t.ex. "För vikarie". Avsnitt som inte nämns stängs av. */
export type PrintPreset = { label: string; keys: string[] };

/**
 * Ram för utskriftssidorna: en verktygsrad (syns inte på papperet) där läraren väljer vad som ska med,
 * och ett "papper" med planeringen. Sidan visas alltid i ljust läge.
 */
export function PrintShell({
  backHref,
  title,
  options,
  presets = [],
  lessonExport,
  children,
}: {
  /** För lektioner: knappar för att ladda ner och mejla med samma val som utskriften. */
  lessonExport?: { id: string; title: string; canEmail: boolean };
  backHref: string;
  /** Vad som skrivs ut, t.ex. "Lektion" eller "Områdesplanering". */
  title: string;
  options: PrintOption[];
  presets?: PrintPreset[];
  children: ReactNode;
}) {
  const router = useRouter();
  const [on, setOn] = useState<Record<string, boolean>>(() => Object.fromEntries(options.map((o) => [o.key, o.on ?? true])));
  const hidden = options.filter((o) => !on[o.key]).map((o) => o.key);
  const shownCount = options.length - hidden.length;
  const activePreset = presets.find((p) => options.every((o) => on[o.key] === p.keys.includes(o.key)));

  useLayoutEffect(() => {
    const html = document.documentElement;
    const wasDark = html.classList.contains("dark");
    html.classList.remove("dark");
    return () => {
      if (wasDark) html.classList.add("dark");
    };
  }, []);

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900 print:bg-white">
      {/* Avsnitt som läraren valt bort döljs både på skärmen och på papperet. */}
      {hidden.length > 0 && <style>{hidden.map((k) => `[data-print-paper] [data-opt="${k}"]{display:none}`).join("\n")}</style>}

      <div className="sticky top-0 z-10 border-b border-slate-200 bg-white/95 shadow-sm backdrop-blur print:hidden">
        <div className="mx-auto max-w-[52rem] px-4">
          <div className="flex items-center gap-3 py-3">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => (window.history.length > 1 ? router.back() : router.push(backHref))}
            >
              <ArrowLeft className="size-4" /> Tillbaka
            </Button>
            <div className="min-w-0 flex-1 border-l border-slate-200 pl-3">
              <div className="truncate text-sm font-semibold text-slate-900">Skriv ut {title.toLowerCase()}</div>
              <div className="text-xs text-slate-500">A4 · förhandsvisning av papperet nedan</div>
            </div>
            {lessonExport && (
              <div className="hidden items-center gap-2 sm:flex">
                <DownloadMenu lessonId={lessonExport.id} options={options.filter((o) => on[o.key]).map((o) => o.key)} size="sm" />
                <EmailButton lessonId={lessonExport.id} title={lessonExport.title} options={options.filter((o) => on[o.key]).map((o) => o.key)} canSend={lessonExport.canEmail} size="sm" />
              </div>
            )}
            <Button type="button" onClick={() => window.print()}>
              <Printer className="size-4" /> Skriv ut
            </Button>
          </div>

          {options.length > 0 && (
            <div className="flex flex-col gap-3 border-t border-slate-100 py-3 sm:flex-row sm:items-start">
              <div className="shrink-0 pt-1.5 sm:w-28">
                <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">Innehåll</div>
                <div className="text-[11px] text-slate-400">{shownCount} av {options.length} valda</div>
              </div>
              <div className="min-w-0 flex-1 space-y-2.5">
                {presets.length > 0 && (
                  <div className="inline-flex rounded-lg bg-slate-100 p-0.5" role="group" aria-label="Färdiga urval">
                    {presets.map((p) => (
                      <button
                        key={p.label}
                        type="button"
                        aria-pressed={activePreset === p}
                        onClick={() => setOn(Object.fromEntries(options.map((o) => [o.key, p.keys.includes(o.key)])))}
                        className={cn(
                          "rounded-md px-3 py-1.5 text-sm font-medium transition",
                          activePreset === p ? "bg-white text-slate-900 shadow-sm ring-1 ring-slate-200" : "text-slate-500 hover:text-slate-800",
                        )}
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>
                )}
                <div className="flex flex-wrap gap-2" role="group" aria-label="Ta med på utskriften">
                  {options.map((o) => {
                    const active = on[o.key];
                    return (
                      <button
                        key={o.key}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setOn((s) => ({ ...s, [o.key]: !s[o.key] }))}
                        className={cn(
                          "inline-flex h-8 items-center gap-1.5 rounded-full pl-2.5 pr-3.5 text-sm font-medium ring-1 ring-inset transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500",
                          active
                            ? "bg-accent-50 text-accent-800 ring-accent-300 hover:bg-accent-100"
                            : "bg-white text-slate-500 ring-slate-200 hover:bg-slate-50 hover:text-slate-800",
                        )}
                      >
                        <span
                          className={cn(
                            "grid size-4.5 place-items-center rounded-full",
                            active ? "bg-accent-600 text-white" : "bg-slate-100 text-slate-400",
                          )}
                        >
                          {active ? <Check className="size-3" strokeWidth={3} /> : <Plus className="size-3" strokeWidth={3} />}
                        </span>
                        {o.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
      <div className="px-4 py-8 print:p-0">
        <article
          data-print-paper
          className="mx-auto max-w-[52rem] rounded-lg bg-white px-10 py-10 shadow-sm ring-1 ring-slate-200 print:max-w-none print:rounded-none print:p-0 print:shadow-none print:ring-0"
        >
          {children}
        </article>
      </div>
    </div>
  );
}
