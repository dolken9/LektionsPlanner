import Link from "next/link";
import { getLessons, getScheduleColors, getScheduleSlots } from "@/lib/data";
import { slotToPass, type SchedulePass } from "@/lib/schedule";
import { passStyle, type ScheduleColors } from "@/lib/class-colors";
import { addDays, isoWeek, parseISO, startOfWeek, todayISO } from "@/lib/dates";
import { PlanMark, lessonPlanState } from "@/components/lesson-card";
import { passFor } from "@/components/schedule-cards";
import { cn } from "@/components/ui";

type MonthLesson = Awaited<ReturnType<typeof getLessons>>[number];
type Item =
  | { kind: "lesson"; time: string; lesson: MonthLesson; pass: SchedulePass | undefined }
  | { kind: "pass"; time: string; pass: SchedulePass };

const MONTH = new Intl.DateTimeFormat("sv-SE", { month: "long", year: "numeric", timeZone: "UTC" });
const WEEKDAYS = ["Mån", "Tis", "Ons", "Tor", "Fre", "Lör", "Sön"];

/** "2026-12" → första dagen i månaden. */
export function monthStart(month: string) {
  return `${month}-01`;
}

export function monthLabel(month: string) {
  const s = MONTH.format(parseISO(monthStart(month)));
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export function shiftMonth(month: string, n: number) {
  const [y, m] = month.split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 1 + n, 1));
  return d.toISOString().slice(0, 7);
}

/**
 * Månadsöversikt: alla pass i schemat och alla lektioner i månaden, med samma markering som veckovyn
 * (bock = planerad, tom ring = inte planerad). Klick på ett pass planerar det, klick på veckan eller dagen öppnar veckovyn.
 */
export async function MonthView({ month }: { month: string }) {
  const today = todayISO();
  const first = monthStart(month);
  const last = addDays(monthStart(shiftMonth(month, 1)), -1);
  const gridStart = startOfWeek(first);
  const gridEnd = addDays(startOfWeek(last), 6);

  const [lessons, slots, colors] = await Promise.all([getLessons({ from: first, to: last }), getScheduleSlots(), getScheduleColors()]);

  const weeks: string[] = [];
  for (let d = gridStart; d <= gridEnd; d = addDays(d, 7)) weeks.push(d);
  // Pass i schemat för varje vecka, bara de dagar som hör till månaden.
  const passes = weeks.flatMap((monday) => slots.map((s) => slotToPass(s, monday))).filter((p) => p.date >= first && p.date <= last);

  const items = new Map<string, Item[]>();
  const add = (date: string, item: Item) => items.set(date, [...(items.get(date) ?? []), item]);
  for (const l of lessons) {
    const pass = passFor(l, passes);
    add(l.lesson_date, { kind: "lesson", time: l.start_time?.slice(0, 5) ?? "", lesson: l, pass });
  }
  for (const p of passes) if (!lessons.some((l) => passFor(l, [p]))) add(p.date, { kind: "pass", time: p.start, pass: p });
  for (const list of items.values()) list.sort((a, b) => a.time.localeCompare(b.time));

  const hasWeekend = [...items.keys()].some((d) => parseISO(d).getUTCDay() % 6 === 0);
  const dayCount = hasWeekend ? 7 : 5;

  const active = lessons.filter((l) => l.status !== "installd");
  const unplanned = passes.filter((p) => !lessons.some((l) => passFor(l, [p]))).length;
  const total = active.length + unplanned;

  return (
    <>
      {total > 0 && (
        <div className="mb-3 flex flex-wrap items-center gap-x-5 gap-y-2 rounded-xl bg-white px-3 py-2 text-xs text-slate-500 ring-1 ring-slate-200 dark:bg-slate-900 dark:text-slate-400 dark:ring-slate-800">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-slate-800 dark:text-slate-100">{active.length} av {total} planerade i {monthLabel(month).split(" ")[0].toLowerCase()}</span>
            <span className="h-1.5 w-28 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
              <span className="block h-full rounded-full bg-accent-500" style={{ width: `${Math.round((active.length / total) * 100)}%` }} />
            </span>
          </div>
          <span className="inline-flex items-center gap-1.5"><PlanMark state="planned" /> Planerad</span>
          <span className="inline-flex items-center gap-1.5"><PlanMark state="empty" /> Inte planerad</span>
          <span className="inline-flex items-center gap-1.5"><PlanMark state="done" /> Genomförd</span>
          <span className="ml-auto hidden sm:inline">Klicka på ett pass för att planera det, eller på veckan för att öppna veckovyn.</span>
        </div>
      )}

      <div className="overflow-x-auto">
        <div className="min-w-[44rem] overflow-hidden rounded-2xl bg-white ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800">
          <div className={cn("grid border-b border-slate-200 text-xs font-semibold text-slate-500 dark:border-slate-800 dark:text-slate-400", hasWeekend ? "grid-cols-[2.5rem_repeat(7,1fr)]" : "grid-cols-[2.5rem_repeat(5,1fr)]")}>
            <div className="px-2 py-2 text-center">v.</div>
            {WEEKDAYS.slice(0, dayCount).map((d) => <div key={d} className="px-2 py-2">{d}</div>)}
          </div>
          {weeks.map((monday) => (
            <div key={monday} className={cn("grid border-b border-slate-100 last:border-0 dark:border-slate-800", hasWeekend ? "grid-cols-[2.5rem_repeat(7,1fr)]" : "grid-cols-[2.5rem_repeat(5,1fr)]")}>
              <Link
                href={`/lektioner?vecka=${monday}`}
                title={`Öppna vecka ${isoWeek(monday)}`}
                className="grid place-items-start justify-center pt-2 text-xs font-semibold text-slate-400 transition hover:bg-accent-50 hover:text-accent-700 dark:text-slate-500 dark:hover:bg-accent-500/10 dark:hover:text-accent-300"
              >
                {isoWeek(monday)}
              </Link>
              {Array.from({ length: dayCount }, (_, i) => addDays(monday, i)).map((date) => (
                <DayCell key={date} date={date} inMonth={date >= first && date <= last} isToday={date === today} items={items.get(date) ?? []} colors={colors} />
              ))}
            </div>
          ))}
        </div>
      </div>
    </>
  );
}

function DayCell({ date, inMonth, isToday, items, colors }: { date: string; inMonth: boolean; isToday: boolean; items: Item[]; colors: ScheduleColors }) {
  return (
    <div className={cn("min-h-28 border-l border-slate-100 p-1.5 dark:border-slate-800", !inMonth && "bg-slate-50/70 dark:bg-slate-950/40", isToday && "bg-accent-50/60 dark:bg-accent-500/10")}>
      <div className="mb-1 flex items-center justify-between px-0.5">
        <Link
          href={`/lektioner?vecka=${startOfWeek(date)}`}
          className={cn(
            "grid size-6 place-items-center rounded-full text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-800",
            isToday ? "bg-accent-600 text-white hover:bg-accent-600 dark:bg-accent-400 dark:text-slate-950" : inMonth ? "text-slate-700 dark:text-slate-300" : "text-slate-300 dark:text-slate-600",
          )}
        >
          {Number(date.slice(8))}
        </Link>
        {inMonth && (
          <Link href={`/lektioner/ny?datum=${date}`} className="rounded px-1 text-xs text-slate-300 hover:bg-slate-100 hover:text-slate-600 dark:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-300" title="Lägg till lektion">
            +
          </Link>
        )}
      </div>
      {inMonth && (
        <div className="space-y-1">
          {items.map((item) => <MonthItem key={item.kind === "lesson" ? item.lesson.id : item.pass.id + item.pass.date} item={item} colors={colors} />)}
        </div>
      )}
    </div>
  );
}

/** En rad i månaden: markering, tid och ämne (och klass), i passets färg. */
function MonthItem({ item, colors }: { item: Item; colors: ScheduleColors }) {
  const pass = item.pass;
  const lesson = item.kind === "lesson" ? item.lesson : null;
  const label = pass?.title ?? lesson?.subject?.name ?? lesson?.title ?? "";
  const cls = pass?.className || lesson?.classes.map((c) => c.name).join(", ");
  const style = passStyle(label, pass?.className ?? lesson?.classes[0]?.name, colors);
  let href: string;
  if (lesson) href = `/lektioner/${lesson.id}`;
  else {
    const params = new URLSearchParams({ datum: pass!.date, tid: pass!.start, langd: String(pass!.minutes), titel: pass!.title });
    if (pass!.subjectId) params.set("amne", pass!.subjectId);
    if (pass!.className) params.set("klass", pass!.className);
    href = `/lektioner/ny?${params}`;
  }
  const state = lesson ? lessonPlanState(lesson) : "empty";
  return (
    <Link
      href={href}
      title={lesson ? `${lesson.title}${pass ? ` · ${pass.details.join(" · ")}` : ""}` : `Inte planerad: ${pass!.title}. Klicka för att planera.`}
      className={cn("flex items-center gap-1.5 rounded-md px-1.5 py-1 text-[11px] leading-tight ring-1 transition hover:brightness-95 dark:hover:brightness-125", style.card, state === "cancelled" && "opacity-60")}
    >
      <PlanMark state={state} small />
      <span className="shrink-0 tabular-nums text-slate-500 dark:text-slate-400">{item.time}</span>
      <span className="truncate font-medium text-slate-700 dark:text-slate-200">{label}</span>
      {cls && <span className="ml-auto shrink-0 font-semibold text-slate-500 dark:text-slate-400">{cls}</span>}
    </Link>
  );
}
