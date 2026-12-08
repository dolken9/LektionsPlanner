const TZ = "Europe/Stockholm";

/** Dagens datum i Sverige som YYYY-MM-DD. */
export function todayISO() {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: TZ }).format(new Date());
}

export function parseISO(d: string) {
  const [y, m, day] = d.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, day));
}

export function toISO(d: Date) {
  return d.toISOString().slice(0, 10);
}

export function addDays(iso: string, n: number) {
  const d = parseISO(iso);
  d.setUTCDate(d.getUTCDate() + n);
  return toISO(d);
}

export function daysBetween(a: string, b: string) {
  return Math.round((parseISO(b).getTime() - parseISO(a).getTime()) / 86400000);
}

/** Måndagen i veckan för ett datum. */
export function startOfWeek(iso: string) {
  const d = parseISO(iso);
  const dow = (d.getUTCDay() + 6) % 7;
  d.setUTCDate(d.getUTCDate() - dow);
  return toISO(d);
}

export function isoWeek(iso: string) {
  const d = parseISO(iso);
  const dow = (d.getUTCDay() + 6) % 7;
  d.setUTCDate(d.getUTCDate() - dow + 3);
  const yearStart = Date.UTC(d.getUTCFullYear(), 0, 1);
  return Math.ceil(((d.getTime() - yearStart) / 86400000 + 1) / 7);
}

const fmt = (opts: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("sv-SE", { timeZone: "UTC", ...opts });

export function formatDate(iso: string | null | undefined) {
  if (!iso) return "";
  return fmt({ day: "numeric", month: "short", year: "numeric" }).format(parseISO(iso));
}

export function formatShort(iso: string) {
  return fmt({ day: "numeric", month: "short" }).format(parseISO(iso));
}

/** T.ex. "Tisdag 8 december". */
export function formatWeekday(iso: string) {
  const s = fmt({ weekday: "long", day: "numeric", month: "long" }).format(parseISO(iso));
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export function weekdayShort(iso: string) {
  return fmt({ weekday: "short" }).format(parseISO(iso));
}

export function monthShort(iso: string) {
  return fmt({ month: "short" }).format(parseISO(iso));
}

export function formatRange(a: string, b: string) {
  return `${formatShort(a)} – ${formatDate(b)}`;
}

export function formatTime(t: string | null | undefined) {
  return t ? t.slice(0, 5) : "";
}

/** Läsåret (aug–jun) som innehåller datumet. */
export function schoolYear(iso: string) {
  const d = parseISO(iso);
  const y = d.getUTCMonth() >= 6 ? d.getUTCFullYear() : d.getUTCFullYear() - 1;
  return { start: `${y}-08-01`, end: `${y + 1}-06-30`, label: `${y}/${String(y + 1).slice(2)}`, startYear: y };
}

/** Terminen (HT/VT) som innehåller datumet. */
export function termOf(iso: string) {
  const d = parseISO(iso);
  const m = d.getUTCMonth();
  const y = d.getUTCFullYear();
  if (m >= 6) return { label: `HT ${y}`, start: `${y}-08-01`, end: `${y}-12-31` };
  return { label: `VT ${y}`, start: `${y}-01-01`, end: `${y}-06-30` };
}
