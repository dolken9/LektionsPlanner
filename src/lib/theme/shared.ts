/** Delade konstanter för temat (ljust / mörkt / följ system). Fungerar både på server och klient. */
export const THEMES = ["light", "dark", "system"] as const;
export type Theme = (typeof THEMES)[number];
export const THEME_COOKIE = "theme";

export function isTheme(v: unknown): v is Theme {
  return typeof v === "string" && (THEMES as readonly string[]).includes(v);
}

/**
 * Körs i <head> innan sidan ritas, så att rätt tema syns direkt utan blink.
 * Läser cookien (standard: följ systemet) och byter automatiskt om systemets inställning ändras.
 */
export const THEME_SCRIPT = `(function(){try{var d=document.documentElement,q=window.matchMedia("(prefers-color-scheme: dark)");function g(){var m=document.cookie.match(/(?:^|; )${THEME_COOKIE}=([^;]*)/);return m?decodeURIComponent(m[1]):"system"}function a(){var t=g();d.classList.toggle("dark",t==="dark"||(t!=="light"&&q.matches))}a();q.addEventListener("change",a)}catch(e){}})()`;
