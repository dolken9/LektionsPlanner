import "server-only";

/**
 * Hämtar schema från Skola24.
 *
 * Skola24 har inget publikt API. Anropen nedan är samma som deras webbschema
 * (web.skola24.se/timetable/timetable-viewer) gör, och är dokumenterade av
 * öppna community-bibliotek. De kan ändras utan förvarning, så allt här är
 * skrivet för att misslyckas snällt: felen blir ett Skola24Error med ett
 * svenskt meddelande som kan visas för läraren.
 */

const BASE = "https://web.skola24.se";
const SCOPE = "8a22163c-8662-4535-9050-bc5e1923df48";
const TIMEOUT_MS = 10_000;

/** selectionType för klass i render/timetable. */
const SELECTION_CLASS = 0;

export class Skola24Error extends Error {}

export type Skola24Unit = { guid: string; name: string };

export type Skola24Class = { guid: string; name: string };

export type Skola24Lesson = {
  id: string;
  /** 1 = måndag … 7 = söndag */
  day: number;
  /** HH:MM */
  start: string;
  /** HH:MM */
  end: string;
  minutes: number;
  /** Första raden i rutan, oftast ämne eller kurs. */
  title: string;
  /** Övriga rader: grupp/klass, lärare, sal. */
  details: string[];
};

// ---------- Domäner ----------

/** Gör om "Göteborg", "goteborg" eller "goteborg.skola24.se" till en giltig Skola24-domän. */
export function normalizeHost(input: string | null | undefined): string | null {
  if (!input) return null;
  let s = input.trim().toLowerCase();
  s = s.replace(/^https?:\/\//, "").replace(/\/.*$/, "");
  s = s.replace(/[åä]/g, "a").replace(/ö/g, "o").replace(/é/g, "e").replace(/\s+/g, "-");
  if (!s.endsWith(".skola24.se")) s = `${s}.skola24.se`;
  return /^[a-z0-9-]+\.skola24\.se$/.test(s) ? s : null;
}

// ---------- Enkel cache i minnet ----------

type Entry = { value: unknown; expires: number };
const cache = new Map<string, Entry>();
const inflight = new Map<string, Promise<unknown>>();

async function cached<T>(key: string, ttlMs: number, load: () => Promise<T>): Promise<T> {
  const hit = cache.get(key);
  if (hit && hit.expires > Date.now()) return hit.value as T;
  const running = inflight.get(key);
  if (running) return running as Promise<T>;
  const p = load()
    .then((value) => {
      cache.set(key, { value, expires: Date.now() + ttlMs });
      if (cache.size > 2000) {
        const now = Date.now();
        for (const [k, e] of cache) if (e.expires <= now) cache.delete(k);
      }
      return value;
    })
    .finally(() => inflight.delete(key));
  inflight.set(key, p);
  return p;
}

// ---------- Begränsning av antal anrop ----------

const buckets = new Map<string, number[]>();

/** Högst `limit` anrop per minut och nyckel (t.ex. lärarens id). */
export function rateLimit(key: string, limit = 30): boolean {
  const now = Date.now();
  const list = (buckets.get(key) ?? []).filter((t) => now - t < 60_000);
  if (list.length >= limit) {
    buckets.set(key, list);
    return false;
  }
  list.push(now);
  buckets.set(key, list);
  return true;
}

// ---------- HTTP ----------

/** Skola24 vill ha sessionskakor från webbschemat innan API-anropen. */
function sessionCookies(host: string): Promise<string> {
  return cached(`cookies:${host}`, 10 * 60_000, async () => {
    try {
      const res = await fetch(`${BASE}/timetable/timetable-viewer/${host}/`, {
        cache: "no-store",
        redirect: "manual",
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      return res.headers
        .getSetCookie()
        .map((c) => c.split(";")[0])
        .join("; ");
    } catch {
      return "";
    }
  });
}

async function post<T = Record<string, unknown>>(host: string, path: string, body: unknown): Promise<T> {
  const cookie = await sessionCookies(host);
  let res: Response;
  try {
    res = await fetch(`${BASE}/api/${path}`, {
      method: "POST",
      cache: "no-store",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        "X-Scope": SCOPE,
        "X-Requested-With": "XMLHttpRequest",
        ...(cookie ? { Cookie: cookie } : {}),
      },
      body: JSON.stringify(body ?? {}),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch {
    throw new Skola24Error("Kunde inte nå Skola24 just nu. Försök igen om en stund.");
  }
  if (!res.ok) throw new Skola24Error(`Skola24 svarade med fel (${res.status}). Försök igen senare.`);
  try {
    return (await res.json()) as T;
  } catch {
    throw new Skola24Error("Skola24 skickade ett svar som appen inte förstår. Deras schema kan ha ändrats.");
  }
}

type Envelope<T> = { data?: T | null; validation?: { message?: string }[] | null; error?: unknown };

function unwrap<T>(json: Envelope<T>, what: string): T {
  const msg = json.validation?.find((v) => v?.message)?.message;
  if (!json.data) throw new Skola24Error(msg ? `Skola24: ${msg}` : `Skola24 skickade inget ${what}.`);
  return json.data;
}

// ---------- Skolor ----------

type RawUnit = { unitGuid?: string; unitId?: string };

/** Skolorna (enheterna) som en kommun har i Skola24. Cachas ett dygn. */
export function getUnits(host: string): Promise<Skola24Unit[]> {
  return cached(`units:${host}`, 24 * 3600_000, async () => {
    const json = await post<Envelope<{ getTimetableViewerUnitsResponse?: { units?: RawUnit[] } }>>(
      host,
      "services/skola24/get/timetable/viewer/units",
      { getTimetableViewerUnitsRequest: { hostName: host } },
    );
    const units = unwrap(json, "skollista").getTimetableViewerUnitsResponse?.units ?? [];
    if (units.length === 0) throw new Skola24Error("Hittade inga skolor för den kommunen i Skola24. Kontrollera adressen.");
    return units
      .filter((u): u is RawUnit & { unitGuid: string } => typeof u.unitGuid === "string")
      .map((u) => ({
        guid: u.unitGuid,
        name: u.unitId ?? u.unitGuid,
      }))
      .sort((a, b) => a.name.localeCompare(b.name, "sv"));
  });
}

// ---------- Schema ----------

async function renderKey(host: string): Promise<string> {
  const json = await post<Envelope<{ key?: string }>>(host, "get/timetable/render/key", {});
  const key = unwrap(json, "nyckel").key;
  if (!key) throw new Skola24Error("Skola24 skickade ingen nyckel för schemat.");
  return key;
}

function schoolYearGuid(host: string): Promise<string | null> {
  return cached(`year:${host}`, 6 * 3600_000, async () => {
    try {
      const json = await post<Envelope<{ activeSchoolYears?: { guid?: string }[] }>>(host, "get/active/school/years", {
        hostName: host,
        checkSchoolYearsFeatures: false,
      });
      return json.data?.activeSchoolYears?.[0]?.guid ?? null;
    } catch {
      return null;
    }
  });
}

type RawLesson = { guidId?: string; texts?: string[]; timeStart?: string; timeEnd?: string; dayOfWeekNumber?: number };

async function render(
  host: string,
  unitGuid: string,
  selection: string,
  selectionType: number,
  week: number,
  year: number,
): Promise<RawLesson[]> {
  const [key, schoolYear] = await Promise.all([renderKey(host), schoolYearGuid(host)]);
  const json = await post<Envelope<{ lessonInfo?: RawLesson[] | null }>>(host, "render/timetable", {
    renderKey: key,
    host,
    unitGuid,
    schoolYear: schoolYear ?? "",
    startDate: null,
    endDate: null,
    scheduleDay: 0,
    blackAndWhite: false,
    width: 1000,
    height: 700,
    selectionType,
    selection,
    showHeader: false,
    periodText: "",
    week,
    year,
    privateFreeTextMode: null,
    privateSelectionMode: false,
    customerKey: "",
  });
  return unwrap(json, "schema").lessonInfo ?? [];
}

function hhmm(t: string | undefined) {
  const m = /^(\d{1,2}):(\d{2})/.exec(t ?? "");
  return m ? `${m[1].padStart(2, "0")}:${m[2]}` : null;
}
function toMinutes(t: string) {
  const [h, m] = t.split(":").map(Number);
  return h * 60 + m;
}

function parseLessons(raw: RawLesson[]): Skola24Lesson[] {
  const seen = new Set<string>();
  const out: Skola24Lesson[] = [];
  for (const l of raw) {
    const start = hhmm(l.timeStart);
    const end = hhmm(l.timeEnd);
    const day = Number(l.dayOfWeekNumber);
    if (!start || !end || !(day >= 1 && day <= 7)) continue;
    const texts = (l.texts ?? []).map((t) => String(t).trim()).filter(Boolean);
    const id = l.guidId ?? `${day}-${start}-${texts.join("|")}`;
    if (seen.has(id)) continue;
    seen.add(id);
    out.push({
      id,
      day,
      start,
      end,
      minutes: Math.max(0, toMinutes(end) - toMinutes(start)),
      title: texts[0] ?? "Lektion",
      details: texts.slice(1),
    });
  }
  return out.sort((a, b) => a.day - b.day || a.start.localeCompare(b.start));
}

// ---------- Klasser ----------

/** Alla klasser på en skola, sorterade naturligt (7A, 7B, 9C). Cachas sex timmar. */
export function getClasses(host: string, unitGuid: string): Promise<Skola24Class[]> {
  return cached(`classes:${host}:${unitGuid}`, 6 * 3600_000, async () => {
    const json = await post<Envelope<{ classes?: { groupGuid?: string; groupName?: string }[] }>>(host, "get/timetable/selection", {
      hostname: host,
      unitGuid,
      filters: { class: true, course: false, group: false, period: false, room: false, student: false, subject: false, teacher: false },
    });
    const list = unwrap(json, "klasslista").classes ?? [];
    return list
      .filter((c): c is { groupGuid: string; groupName: string } => typeof c.groupGuid === "string" && typeof c.groupName === "string")
      .map((c) => ({ guid: c.groupGuid, name: c.groupName }))
      .sort((a, b) => a.name.localeCompare(b.name, "sv", { numeric: true }));
  });
}

/** En klass schema för en ISO-vecka. Cachas en kvart. */
export function getClassSchedule(opts: {
  host: string;
  unitGuid: string;
  classGuid: string;
  week: number;
  year: number;
}): Promise<Skola24Lesson[]> {
  const { host, unitGuid, classGuid, week, year } = opts;
  return cached(`class:${host}:${unitGuid}:${classGuid}:${year}-${week}`, 15 * 60_000, async () =>
    parseLessons(await render(host, unitGuid, classGuid, SELECTION_CLASS, week, year)),
  );
}
