/**
 * Färger per klass i lärarens schema (t.ex. 7A blå, 9E grön). Används både på servern och i webbläsaren.
 * Klasser utan vald färg får en färg utifrån namnet, så att olika klasser skiljer sig åt direkt.
 */
import { categoryStyle } from "@/lib/subject-colors";

export type ClassColorStyle = { label: string; dot: string; card: string; bar: string; border: string };

/** Fasta Tailwind-klasser (måste stå utskrivna för att Tailwind ska hitta dem). */
export const CLASS_COLORS = {
  sky: { label: "Blå", dot: "bg-sky-500", card: "bg-sky-50 dark:bg-sky-500/10 ring-sky-200 dark:ring-sky-500/30", bar: "bg-sky-500", border: "border-sky-500" },
  rose: { label: "Röd", dot: "bg-rose-500", card: "bg-rose-50 dark:bg-rose-500/10 ring-rose-200 dark:ring-rose-500/30", bar: "bg-rose-500", border: "border-rose-500" },
  emerald: { label: "Grön", dot: "bg-emerald-500", card: "bg-emerald-50 dark:bg-emerald-500/10 ring-emerald-200 dark:ring-emerald-500/30", bar: "bg-emerald-500", border: "border-emerald-500" },
  amber: { label: "Gul", dot: "bg-amber-400", card: "bg-amber-50 dark:bg-amber-500/10 ring-amber-200 dark:ring-amber-500/30", bar: "bg-amber-400", border: "border-amber-400" },
  violet: { label: "Lila", dot: "bg-violet-500", card: "bg-violet-50 dark:bg-violet-500/10 ring-violet-200 dark:ring-violet-500/30", bar: "bg-violet-500", border: "border-violet-500" },
  orange: { label: "Orange", dot: "bg-orange-500", card: "bg-orange-50 dark:bg-orange-500/10 ring-orange-200 dark:ring-orange-500/30", bar: "bg-orange-500", border: "border-orange-500" },
  pink: { label: "Rosa", dot: "bg-pink-500", card: "bg-pink-50 dark:bg-pink-500/10 ring-pink-200 dark:ring-pink-500/30", bar: "bg-pink-500", border: "border-pink-500" },
  teal: { label: "Turkos", dot: "bg-teal-500", card: "bg-teal-50 dark:bg-teal-500/10 ring-teal-200 dark:ring-teal-500/30", bar: "bg-teal-500", border: "border-teal-500" },
  indigo: { label: "Indigo", dot: "bg-indigo-500", card: "bg-indigo-50 dark:bg-indigo-500/10 ring-indigo-200 dark:ring-indigo-500/30", bar: "bg-indigo-500", border: "border-indigo-500" },
  lime: { label: "Limegrön", dot: "bg-lime-500", card: "bg-lime-50 dark:bg-lime-500/10 ring-lime-200 dark:ring-lime-500/30", bar: "bg-lime-500", border: "border-lime-500" },
  fuchsia: { label: "Magenta", dot: "bg-fuchsia-500", card: "bg-fuchsia-50 dark:bg-fuchsia-500/10 ring-fuchsia-200 dark:ring-fuchsia-500/30", bar: "bg-fuchsia-500", border: "border-fuchsia-500" },
  slate: { label: "Grå", dot: "bg-slate-500", card: "bg-slate-50 dark:bg-slate-800/60 ring-slate-200 dark:ring-slate-700", bar: "bg-slate-500", border: "border-slate-500 dark:border-slate-400" },
} satisfies Record<string, ClassColorStyle>;

export type ClassColorKey = keyof typeof CLASS_COLORS;
export const CLASS_COLOR_KEYS = Object.keys(CLASS_COLORS) as ClassColorKey[];

export function isClassColorKey(v: unknown): v is ClassColorKey {
  return typeof v === "string" && (CLASS_COLOR_KEYS as string[]).includes(v);
}

export type ScheduleColorBy = "subject" | "class";

/** "9 C" och "9C" räknas som samma klass. */
export function classKey(name: string) {
  return name.toLowerCase().replace(/\s+/g, "").slice(0, 60);
}

/** Tar bort tomma och dubbletter ("9 C" = "9C") och sorterar 7A, 7B, 8A … */
export function uniqueClassNames(names: (string | null | undefined)[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of names) {
    const name = (raw ?? "").trim();
    const key = classKey(name);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    out.push(name);
  }
  return out.sort((a, b) => a.localeCompare(b, "sv", { numeric: true }));
}

/** Färgen en klass får om läraren inte har valt någon: samma namn ger alltid samma färg. */
export function defaultClassColor(name: string): ClassColorKey {
  const key = classKey(name);
  let h = 0;
  for (const ch of key) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const palette = CLASS_COLOR_KEYS.filter((k) => k !== "slate");
  return palette[h % palette.length];
}

/** Lärarens valda färg för klassen, annars standardfärgen. */
export function classColorKey(name: string, chosen: Record<string, string>): ClassColorKey {
  const c = chosen[classKey(name)];
  return isClassColorKey(c) ? c : defaultClassColor(name);
}

export type ScheduleColors = { by: ScheduleColorBy; classColors: Record<string, string> };

/** Stil för ett pass i schemat: efter klass om läraren valt det och passet har en klass, annars efter ämne. */
export function passStyle(title: string, className: string | null | undefined, colors: ScheduleColors): { card: string; bar: string } {
  if (colors.by === "class" && className) return CLASS_COLORS[classColorKey(className, colors.classColors)];
  return categoryStyle(title);
}
