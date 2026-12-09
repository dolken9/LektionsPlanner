import "server-only";
import { getScheduleSlots, type SchoolClass, type ScheduleSlot, type Subject } from "@/lib/data";
import { addDays, parseISO } from "@/lib/dates";

/** Ett pass i lärarens veckoschema, placerat på ett datum i en viss vecka. */
export type SchedulePass = {
  id: string;
  /** 1 = måndag … 7 = söndag */
  day: number;
  date: string;
  start: string;
  end: string;
  minutes: number;
  title: string;
  details: string[];
  subjectId: string | null;
  classId: string | null;
  /** Klassens namn i Skola24, t.ex. "9C" (tomt om passet saknar klass). */
  className: string;
};

/** ISO-vecka och ISO-år för veckan som börjar på måndagen `monday`. */
export function isoWeekYear(monday: string) {
  const thursday = parseISO(addDays(monday, 3));
  const year = thursday.getUTCFullYear();
  const week = Math.ceil(((thursday.getTime() - Date.UTC(year, 0, 1)) / 86400000 + 1) / 7);
  return { week, year };
}

/** Vanliga förkortningar i scheman → del av Skolverkets ämneskod (GRGR*MAT*01). */
const ABBREVIATIONS: Record<string, string> = {
  ma: "MAT", sv: "SVE", sva: "SVA", en: "ENG", eng: "ENG", bi: "BIO", fy: "FYS", ke: "KEM", hi: "HIS",
  ge: "GEO", re: "REL", sh: "SAM", id: "IDR", idh: "IDR", mu: "MUS", bl: "BIL", bd: "BIL", sl: "SLJ",
  tk: "TEK", te: "TEK", hkk: "HKK", hk: "HKK",
};

/** Försöker para ihop en lektions rubrik (t.ex. "Matematik" eller "MA 9C") med ett av lärarens ämnen. */
export function matchSubject(title: string, subjects: Subject[]): string | null {
  const t = title.toLowerCase();
  const byName = subjects.find((s) => t.includes(s.name.toLowerCase()));
  if (byName) return byName.id;
  const abbr = ABBREVIATIONS[t.split(/[^a-zåäö]+/)[0]];
  if (!abbr) return null;
  return subjects.find((s) => s.skolverket_code?.slice(4, 7) === abbr)?.id ?? null;
}

/** Hittar lärarens klass med samma namn som i Skola24 ("9 C" = "9C"), helst i rätt ämne. */
export function matchClass(className: string, subjectId: string | null, classes: SchoolClass[]): string | null {
  const norm = (x: string) => x.toLowerCase().replace(/\s+/g, "");
  const wanted = norm(className);
  if (!wanted) return null;
  const same = classes.filter((c) => norm(c.name) === wanted);
  return (subjectId ? same.find((c) => c.subject_id === subjectId) : same[0])?.id ?? null;
}

export function toMinutes(t: string) {
  const [h, m] = t.split(":").map(Number);
  return h * 60 + m;
}

export function slotToPass(slot: ScheduleSlot, monday: string): SchedulePass {
  const start = slot.start_time.slice(0, 5);
  const end = slot.end_time.slice(0, 5);
  return {
    id: slot.id,
    day: slot.weekday,
    date: addDays(monday, slot.weekday - 1),
    start,
    end,
    minutes: toMinutes(end) - toMinutes(start),
    title: slot.title,
    details: [slot.class_name, slot.details ?? slot.room ?? ""].filter(Boolean),
    subjectId: slot.subject_id,
    classId: slot.class_id,
    className: slot.class_name,
  };
}

/** Lärarens eget veckoschema (från Skapa schema) placerat i veckan som börjar på `monday`. */
export async function getWeekPasses(monday: string): Promise<SchedulePass[]> {
  const slots = await getScheduleSlots();
  return slots.map((s) => slotToPass(s, monday));
}
