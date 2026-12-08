"use client";

import { useSyncExternalStore } from "react";
import { THEME_COOKIE, isTheme, type Theme } from "./shared";

const listeners = new Set<() => void>();

export function readThemeCookie(): Theme {
  const m = document.cookie.match(new RegExp(`(?:^|; )${THEME_COOKIE}=([^;]*)`));
  const v = m ? decodeURIComponent(m[1]) : null;
  return isTheme(v) ? v : "system";
}

/** Sätter klassen .dark på <html> utifrån valt tema och systemets inställning. */
export function applyTheme(theme: Theme, animate = false) {
  const root = document.documentElement;
  const dark = theme === "dark" || (theme === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);
  if (animate) {
    root.classList.add("theme-transition");
    window.setTimeout(() => root.classList.remove("theme-transition"), 250);
  }
  root.classList.toggle("dark", dark);
}

/** Sparar temat i en cookie (ett år) och uppdaterar sidan direkt. */
export function storeTheme(theme: Theme, animate = false) {
  document.cookie = `${THEME_COOKIE}=${encodeURIComponent(theme)}; path=/; max-age=31536000; SameSite=Lax`;
  applyTheme(theme, animate);
  listeners.forEach((l) => l());
}

function subscribe(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}

/** Aktuellt valt tema. På servern (och vid hydrering) okänt: null. */
export function useTheme(): Theme | null {
  return useSyncExternalStore(subscribe, readThemeCookie, () => null);
}
