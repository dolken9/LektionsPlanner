import Link from "next/link";
import { CalendarClock, ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { getLessons, getSubjects } from "@/lib/data";
import { getWeekSchedule, type SchedulePass } from "@/lib/schedule";
import { addDays, formatShort, isoWeek, startOfWeek, todayISO, weekdayShort } from "@/lib/dates";
import { ButtonLink, PageHeader, buttonClass, cn } from "@/components/ui";
import { LessonCard } from "@/components/lesson-card";

export const metadata = { title: "Lektioner" };

export default async function LessonsPage({ searchParams }: PageProps<"/lektioner">) {
  const sp = await searchParams;
  const today = todayISO();
  const raw = typeof sp.vecka === "string" && /^\d{4}-\d{2}-\d{2}$/.test(sp.vecka) ? sp.vecka : today;
  const monday = startOfWeek(raw);
  const sunday = addDays(monday, 6);
  const [lessons, subjects] = await Promise.all([getLessons({ from: monday, to: sunday }), getSubjects()]);
  const schedule = await getWeekSchedule(monday, subjects);
  // Pass i Skola24-schemat som ännu inte har en planerad lektion samma dag och tid.
  const passes = schedule.status === "ok"
    ? schedule.passes.filter((p) => !lessons.some((l) => l.lesson_date === p.date && l.start_time?.slice(0, 5) === p.start))
    : [];
  const hasWeekend = lessons.some((l) => l.lesson_date > addDays(monday, 4)) || passes.some((p) => p.day > 5);
  const days = Array.from({ length: hasWeekend ? 7 : 5 }, (_, i) => addDays(monday, i));
  const isThisWeek = monday === startOfWeek(today);

  return (
    <>
      <PageHeader
        title="Lektioner"
        description="Veckans lektioner. Klicka på en dag för att planera en ny lektion."
        actions={<ButtonLink href={`/lektioner/ny?datum=${isThisWeek ? today : monday}`}><Plus className="size-4" /> Ny lektion</ButtonLink>}
      />

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Link href={`/lektioner?vecka=${addDays(monday, -7)}`} className={buttonClass({ variant: "secondary", size: "sm" })} aria-label="Föregående vecka">
            <ChevronLeft className="size-4" />
          </Link>
          <Link href={`/lektioner?vecka=${addDays(monday, 7)}`} className={buttonClass({ variant: "secondary", size: "sm" })} aria-label="Nästa vecka">
            <ChevronRight className="size-4" />
          </Link>
          {!isThisWeek && (
            <Link href="/lektioner" className={buttonClass({ variant: "ghost", size: "sm" })}>Idag</Link>
          )}
        </div>
        <div className="text-lg font-semibold">
          Vecka {isoWeek(monday)} <span className="font-normal text-slate-500 dark:text-slate-400">· {formatShort(monday)} – {formatShort(sunday)}</span>
        </div>
      </div>

      <ScheduleNotice schedule={schedule} />

      <div className={cn("grid gap-3", hasWeekend ? "md:grid-cols-7" : "md:grid-cols-5")}>
        {days.map((d) => {
          const list = lessons.filter((l) => l.lesson_date === d);
          const dayPasses = passes.filter((p) => p.date === d);
          const isToday = d === today;
          return (
            <div key={d} className={cn("flex min-h-48 flex-col rounded-2xl p-2.5 ring-1", isToday ? "bg-indigo-50/60 dark:bg-indigo-500/10 ring-indigo-200 dark:ring-indigo-500/30" : "bg-white dark:bg-slate-900 ring-slate-200 dark:ring-slate-800")}>
              <div className="mb-2 flex items-baseline justify-between px-1">
                <span className={cn("text-sm font-semibold capitalize", isToday ? "text-indigo-700 dark:text-indigo-300" : "text-slate-700 dark:text-slate-300")}>{weekdayShort(d).replace(".", "")}</span>
                <span className={cn("text-xs", isToday ? "font-semibold text-indigo-700 dark:text-indigo-300" : "text-slate-400 dark:text-slate-500")}>{formatShort(d)}</span>
              </div>
              <div className="flex-1 space-y-2">
                {mergeByTime(list, dayPasses).map((item) =>
                  item.kind === "lesson"
                    ? <LessonCard key={item.lesson.id} lesson={item.lesson} compact />
                    : <PassCard key={item.pass.id} pass={item.pass} />,
                )}
              </div>
              <Link
                href={`/lektioner/ny?datum=${d}`}
                className="mt-2 flex items-center justify-center gap-1 rounded-lg py-1.5 text-xs font-medium text-slate-400 dark:text-slate-500 transition hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-700 dark:hover:text-slate-300"
              >
                <Plus className="size-3.5" /> Lägg till
              </Link>
            </div>
          );
        })}
      </div>
      {lessons.length === 0 && passes.length === 0 && (
        <p className="mt-6 text-center text-sm text-slate-500 dark:text-slate-400">Inga lektioner planerade den här veckan.</p>
      )}
    </>
  );
}

type Item = { kind: "lesson"; time: string; lesson: Awaited<ReturnType<typeof getLessons>>[number] } | { kind: "pass"; time: string; pass: SchedulePass };

/** Planerade lektioner och schemapass i tidsordning (lektioner utan tid hamnar först). */
function mergeByTime(list: Awaited<ReturnType<typeof getLessons>>, dayPasses: SchedulePass[]): Item[] {
  const items: Item[] = [
    ...list.map((lesson) => ({ kind: "lesson" as const, time: lesson.start_time?.slice(0, 5) ?? "", lesson })),
    ...dayPasses.map((pass) => ({ kind: "pass" as const, time: pass.start, pass })),
  ];
  return items.sort((a, b) => a.time.localeCompare(b.time));
}

/** Ett pass från Skola24 som ännu inte är planerat. Klick skapar en lektion med tid och längd ifyllda. */
function PassCard({ pass }: { pass: SchedulePass }) {
  const params = new URLSearchParams({ datum: pass.date, tid: pass.start, langd: String(pass.minutes), titel: pass.title });
  if (pass.subjectId) params.set("amne", pass.subjectId);
  return (
    <Link
      href={`/lektioner/ny?${params}`}
      title="Från ditt schema i Skola24. Klicka för att planera lektionen."
      className="block rounded-xl border border-dashed border-slate-300 dark:border-slate-700 px-2.5 py-2 text-xs transition hover:border-indigo-400 hover:bg-indigo-50/60 dark:hover:border-indigo-500/60 dark:hover:bg-indigo-500/10"
    >
      <div className="flex items-center gap-1 text-slate-500 dark:text-slate-400">
        <CalendarClock className="size-3.5 shrink-0" /> {pass.start}–{pass.end}
      </div>
      <div className="mt-0.5 font-medium text-slate-700 dark:text-slate-200">{pass.title}</div>
      {pass.details.length > 0 && <div className="truncate text-slate-500 dark:text-slate-400">{pass.details.join(" · ")}</div>}
      <div className="mt-1 flex items-center gap-1 font-medium text-indigo-600 dark:text-indigo-400"><Plus className="size-3" /> Planera</div>
    </Link>
  );
}

function ScheduleNotice({ schedule }: { schedule: Awaited<ReturnType<typeof getWeekSchedule>> }) {
  if (schedule.status === "off") {
    return (
      <p className="mb-3 text-sm text-slate-500 dark:text-slate-400">
        <CalendarClock className="mr-1 inline size-4 align-text-bottom" />
        Vill du se ditt schema här? Koppla Skola24 under <Link href="/installningar" className="font-medium text-indigo-600 dark:text-indigo-400 hover:underline">Inställningar</Link>.
      </p>
    );
  }
  if (schedule.status === "error") {
    return (
      <p className="mb-3 rounded-xl bg-amber-50 dark:bg-amber-500/10 px-3 py-2 text-sm text-amber-800 dark:text-amber-200 ring-1 ring-amber-200 dark:ring-amber-500/30">
        Schemat från Skola24 kunde inte visas: {schedule.message}
      </p>
    );
  }
  if (schedule.passes.length === 0) {
    return (
      <p className="mb-3 text-sm text-slate-500 dark:text-slate-400">
        <CalendarClock className="mr-1 inline size-4 align-text-bottom" />
        Skola24 visar inga lektioner för dig den här veckan. Det kan vara lov, fel lärarkod, eller att kommunen inte visar lärarscheman.
      </p>
    );
  }
  return null;
}
