"use client";

import { useLayoutEffect, useTransition } from "react";
import { Monitor, Moon, Sun } from "lucide-react";
import { cn } from "@/components/ui";
import { applyTheme, readThemeCookie, storeTheme, useTheme } from "@/lib/theme/client";
import type { Theme } from "@/lib/theme/shared";
import { saveTheme } from "@/app/theme-actions";

const options: { value: Theme; label: string; icon: typeof Sun }[] = [
  { value: "light", label: "Ljust", icon: Sun },
  { value: "dark", label: "Mörkt", icon: Moon },
  { value: "system", label: "System", icon: Monitor },
];

/**
 * Segmenterad väljare för tema. Med `persist` sparas valet även på användarens profil,
 * så att det följer med till andra enheter.
 */
export function ThemeToggle({
  persist = false,
  showLabels = false,
  className,
}: {
  persist?: boolean;
  showLabels?: boolean;
  className?: string;
}) {
  const theme = useTheme();
  const [, startTransition] = useTransition();

  function choose(next: Theme) {
    storeTheme(next, true);
    if (persist) startTransition(() => saveTheme(next));
  }

  return (
    <div
      role="radiogroup"
      aria-label="Tema"
      className={cn(
        "inline-flex items-center gap-0.5 rounded-lg bg-slate-100 p-0.5 ring-1 ring-inset ring-slate-200 dark:bg-slate-800/60 dark:ring-slate-700/60",
        className,
      )}
    >
      {options.map(({ value, label, icon: Icon }) => {
        const active = theme === value;
        return (
          <button
            key={value}
            type="button"
            role="radio"
            aria-checked={active}
            title={label === "System" ? "Följ systemets inställning" : `${label} tema`}
            onClick={() => choose(value)}
            className={cn(
              "inline-flex flex-1 items-center justify-center gap-1.5 rounded-md px-2 py-1.5 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-indigo-500",
              active
                ? "bg-white text-slate-900 shadow-sm dark:bg-slate-700 dark:text-white"
                : "text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200",
            )}
          >
            <Icon className="size-3.5" />
            <span className={showLabels ? undefined : "sr-only"}>{label}</span>
          </button>
        );
      })}
    </div>
  );
}

/**
 * Synkar temat som är sparat på profilen med webbläsarens cookie (t.ex. vid inloggning på en ny enhet),
 * och lägger tillbaka klassen om React rensat den i utvecklingsläge.
 */
export function ThemeSync({ saved }: { saved: Theme | null }) {
  useLayoutEffect(() => {
    const current = readThemeCookie();
    if (saved && saved !== current) storeTheme(saved);
    else applyTheme(current);
  }, [saved]);
  return null;
}
