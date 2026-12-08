import "server-only";
import { getProfile, type Subject } from "@/lib/data";
import { addDays, parseISO } from "@/lib/dates";
import { getTeacherSchedule, rateLimit, Skola24Error, type Skola24Lesson } from "@/lib/skola24";

export type SchedulePass = Skola24Lesson & { date: string; subjectId: string | null };

export type WeekSchedule =
  | { status: "off" }
  | { status: "ok"; passes: SchedulePass[]; unitName: string | null }
  | { status: "error"; message: string };

/** ISO-vecka och ISO-år för veckan som börjar på måndagen `monday`. */
function isoWeekYear(monday: string) {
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

/** Försöker para ihop passets rubrik (t.ex. "Matematik" eller "MA 7B") med ett av lärarens ämnen. */
function matchSubject(title: string, subjects: Subject[]): string | null {
  const t = title.toLowerCase();
  const byName = subjects.find((s) => t.includes(s.name.toLowerCase()));
  if (byName) return byName.id;
  const abbr = ABBREVIATIONS[t.split(/[^a-zåäö]+/)[0]];
  if (!abbr) return null;
  return subjects.find((s) => s.skolverket_code?.slice(4, 7) === abbr)?.id ?? null;
}

/** Lärarens Skola24-schema för veckan, om läraren har kopplat sitt schema i inställningarna. */
export async function getWeekSchedule(monday: string, subjects: Subject[]): Promise<WeekSchedule> {
  const { profile, user } = await getProfile();
  const host = profile?.skola24_host;
  const unitGuid = profile?.skola24_unit_guid;
  const signature = profile?.skola24_signature;
  if (!host || !unitGuid || !signature) return { status: "off" };

  if (!rateLimit(`schedule:${user.id}`, 30)) {
    return { status: "error", message: "Schemat har hämtats många gånger på kort tid. Vänta en minut." };
  }
  const { week, year } = isoWeekYear(monday);
  try {
    const lessons = await getTeacherSchedule({ host, unitGuid, signature, week, year });
    return {
      status: "ok",
      unitName: profile?.skola24_unit_name ?? null,
      passes: lessons.map((l) => ({ ...l, date: addDays(monday, l.day - 1), subjectId: matchSubject(l.title, subjects) })),
    };
  } catch (e) {
    return {
      status: "error",
      message: e instanceof Skola24Error ? e.message : "Kunde inte hämta schemat från Skola24 just nu.",
    };
  }
}
