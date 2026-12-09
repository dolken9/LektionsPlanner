"use client";

import { useLayoutEffect, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Printer } from "lucide-react";
import { Button } from "@/components/ui";

export type PrintOption = { key: string; label: string; on?: boolean };

/**
 * Ram för utskriftssidorna: verktygsrad (syns inte på papperet) med val av vad som ska med,
 * och ett "papper" med planeringen. Sidan visas alltid i ljust läge.
 */
export function PrintShell({ backHref, options, children }: { backHref: string; options: PrintOption[]; children: ReactNode }) {
  const router = useRouter();
  const [on, setOn] = useState(() => Object.fromEntries(options.map((o) => [o.key, o.on ?? true])));
  const hidden = options.filter((o) => !on[o.key]).map((o) => o.key).join(" ");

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
      <div className="sticky top-0 z-10 border-b border-slate-200 bg-white/90 backdrop-blur print:hidden">
        <div className="mx-auto flex max-w-[52rem] flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => (window.history.length > 1 ? router.back() : router.push(backHref))}
          >
            <ArrowLeft className="size-4" /> Tillbaka
          </Button>
          {options.length > 0 && (
            <div className="flex flex-1 flex-wrap items-center gap-x-4 gap-y-1 text-sm text-slate-600">
              <span className="font-medium text-slate-800">Ta med:</span>
              {options.map((o) => (
                <label key={o.key} className="inline-flex cursor-pointer items-center gap-1.5">
                  <input
                    type="checkbox"
                    className="size-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                    checked={on[o.key]}
                    onChange={(e) => setOn((s) => ({ ...s, [o.key]: e.target.checked }))}
                  />
                  {o.label}
                </label>
              ))}
            </div>
          )}
          <Button type="button" size="sm" className="ml-auto" onClick={() => window.print()}>
            <Printer className="size-4" /> Skriv ut
          </Button>
        </div>
      </div>
      <div className="px-4 py-8 print:p-0">
        <article
          data-hide={hidden}
          className="print-paper mx-auto max-w-[52rem] rounded-lg bg-white px-10 py-10 shadow-sm ring-1 ring-slate-200 print:max-w-none print:rounded-none print:p-0 print:shadow-none print:ring-0"
        >
          {children}
        </article>
      </div>
    </div>
  );
}
