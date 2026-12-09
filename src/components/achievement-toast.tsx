"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { CalendarCheck, CircleCheckBig, PartyPopper, X } from "lucide-react";
import { dismissAchievements } from "@/app/(app)/achievement-actions";
import { TIER_STYLES, type Achievement } from "@/lib/achievements";
import { cn } from "@/components/ui";

const CONFETTI = ["bg-accent-400", "bg-amber-400", "bg-emerald-400", "bg-rose-400", "bg-violet-400", "bg-sky-400"];

export function AchievementIcon({ achievement, className }: { achievement: Achievement; className?: string }) {
  const Icon = achievement.track === "planned" ? CalendarCheck : CircleCheckBig;
  return <Icon className={className} />;
}

/** Gratulation som visas när läraren har låst upp nya utmärkelser. */
export function AchievementToast({ items }: { items: Achievement[] }) {
  const [open, setOpen] = useState(items.length > 0);
  const [, startTransition] = useTransition();
  if (!open || items.length === 0) return null;

  const close = () => {
    setOpen(false);
    startTransition(() => dismissAchievements());
  };
  const top = items[items.length - 1];
  const many = items.length > 1;

  return (
    <div role="status" aria-live="polite" className="fixed inset-x-4 bottom-4 z-50 sm:inset-x-auto sm:right-6 sm:bottom-6 sm:w-96">
      <div className="animate-achievement-in relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xl shadow-accent-500/10 dark:border-slate-800 dark:bg-slate-900">
        <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-0">
          {CONFETTI.concat(CONFETTI).map((c, i) => (
            <span
              key={i}
              className={cn("animate-confetti absolute top-0 size-1.5 rounded-sm opacity-0", c)}
              style={{ left: `${6 + i * 8}%`, animationDelay: `${(i % 6) * 70}ms` }}
            />
          ))}
        </div>
        <button
          onClick={close}
          className="absolute top-3 right-3 rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:text-slate-500 dark:hover:bg-slate-800 dark:hover:text-slate-300"
          aria-label="Stäng"
        >
          <X className="size-4" />
        </button>
        <div className="flex items-start gap-4">
          <span className={cn("grid size-12 shrink-0 place-items-center rounded-full shadow-sm ring-4", TIER_STYLES[top.tier].badge, TIER_STYLES[top.tier].ring)}>
            <AchievementIcon achievement={top} className="size-6" />
          </span>
          <div className="min-w-0 pr-6">
            <p className="flex items-center gap-1.5 text-sm font-medium text-accent-600 dark:text-accent-400">
              <PartyPopper className="size-4" /> Grattis!
            </p>
            <h3 className="mt-0.5 font-semibold text-slate-900 dark:text-slate-100">
              {many ? `Du har låst upp ${items.length} utmärkelser` : top.title}
            </h3>
            {many ? (
              <ul className="mt-2 space-y-1 text-sm text-slate-600 dark:text-slate-400">
                {items.slice(-4).map((a) => (
                  <li key={a.key} className="flex items-center gap-2">
                    <AchievementIcon achievement={a} className="size-3.5 shrink-0 text-slate-400 dark:text-slate-500" />
                    <span className="truncate">{a.description}</span>
                  </li>
                ))}
                {items.length > 4 && <li className="text-slate-400 dark:text-slate-500">…och {items.length - 4} till</li>}
              </ul>
            ) : (
              <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-400">{top.description}</p>
            )}
            <Link href="/utmarkelser" onClick={close} className="mt-3 inline-block text-sm font-medium text-accent-600 hover:text-accent-500 dark:text-accent-400 dark:hover:text-accent-300">
              Se alla utmärkelser →
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
