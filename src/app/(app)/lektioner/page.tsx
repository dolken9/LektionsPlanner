import Link from "next/link";
import { CalendarClock, ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { getLessons, getScheduleColors } from "@/lib/data";
import { getWeekPasses, type SchedulePass } from "@/lib/schedule";
import { CLASS_COLORS, classColorKey, passStyle, type ScheduleColors } from "@/lib/class-colors";
import { addDays, formatShort, isoWeek, startOfWeek, todayISO, weekdayShort } from "@/lib/dates";
import { ButtonLink, PageHeader, buttonClass, cn } from "@/components/ui";
import { LessonCard, PlanMark, lessonPlanState } from "@/components/lesson-card";

export const metadata = { title: "Lektioner" };

export default async function LessonsPage({ searchParams }: PageProps<"/lektioner">) {
  const sp = await searchParams;
  const today = todayISO();
  const raw = typeof sp.vecka === "string" && /^\d{4}-\d{2}-\d{2}$/.test(sp.vecka) ? sp.vecka : today;
  const monday = startOfWeek(raw);
  const sunday = addDays(monday, 6);
  const [lessons, allPasses, colors] = await Promise.all([getLessons({ from: monday, to: sunday }), getWeekPasses(monday), getScheduleColors()]);
  // Pass i lärarens schema som ännu inte har en planerad lektion samma dag och tid.
  const passes = allPasses.filter((p) => !lessons.some((l) => l.lesson_date === p.date && l.start_time?.slice(0, 5) === p.start));
  const hasWeekend = lessons.some((l) => l.lesson_date > addDays(monday, 4)) || passes.some((p) => p.day > 5);
  const days = Array.from({ length: hasWeekend ? 7 : 5 }, (_, i) => addDays(monday, i));
  const isThisWeek = monday === startOfWeek(today);
  // Hur mycket av veckan som är planerat: skapade lektioner av alla lektioner och pass som inte är planerade.
  const active = lessons.filter((l) => l.status !== "installd");
  const plannedCount = active.length;
  const totalCount = active.length + passes.length;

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

      {allPasses.length === 0 && <ScheduleNotice />}

      {totalCount > 0 && (
        <div className="mb-3 flex flex-wrap items-center gap-x-5 gap-y-2 rounded-xl bg-white px-3 py-2 text-xs text-slate-500 ring-1 ring-slate-200 dark:bg-slate-900 dark:text-slate-400 dark:ring-slate-800">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-slate-800 dark:text-slate-100">
              {plannedCount} av {totalCount} planerade
            </span>
            <span className="h-1.5 w-28 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
              <span className="block h-full rounded-full bg-accent-500" style={{ width: `${Math.round((plannedCount / totalCount) * 100)}%` }} />
            </span>
          </div>
          <span className="inline-flex items-center gap-1.5"><PlanMark state="planned" /> Planerad</span>
          <span className="inline-flex items-center gap-1.5"><PlanMark state="empty" /> Inte planerad</span>
          <span className="inline-flex items-center gap-1.5"><PlanMark state="done" /> Genomförd</span>
        </div>
      )}

      <div className={cn("grid gap-3", hasWeekend ? "md:grid-cols-7" : "md:grid-cols-5")}>
        {days.map((d) => {
          const list = lessons.filter((l) => l.lesson_date === d);
          const dayPasses = passes.filter((p) => p.date === d);
          const isToday = d === today;
          return (
            <div key={d} className={cn("flex min-h-48 flex-col rounded-2xl p-2.5 ring-1", isToday ? "bg-accent-50/60 dark:bg-accent-500/10 ring-accent-200 dark:ring-accent-500/30" : "bg-white dark:bg-slate-900 ring-slate-200 dark:ring-slate-800")}>
              <div className="mb-2 flex items-baseline justify-between px-1">
                <span className={cn("text-sm font-semibold capitalize", isToday ? "text-accent-700 dark:text-accent-300" : "text-slate-700 dark:text-slate-300")}>{weekdayShort(d).replace(".", "")}</span>
                <span className={cn("text-xs", isToday ? "font-semibold text-accent-700 dark:text-accent-300" : "text-slate-400 dark:text-slate-500")}>{formatShort(d)}</span>
              </div>
              <div className="flex-1 space-y-2">
                {mergeByTime(list, dayPasses).map((item) =>
                  item.kind === "lesson"
                    ? passFor(item.lesson, allPasses)
                      ? <PlannedPassCard key={item.lesson.id} lesson={item.lesson} pass={passFor(item.lesson, allPasses)!} colors={colors} />
                      : <LessonCard key={item.lesson.id} lesson={item.lesson} compact borderClass={lessonBorder(item.lesson, colors)} />
                    : <PassCard key={item.pass.id} pass={item.pass} colors={colors} />,
                )}
              </div>
              <Link
                href={`/lektioner/ny?datum=${d}`}
                className="mt-2 flex items-center justify-center gap-1 rounded-lg py-1.5 text-xs font-medium text-slate-400 dark:text-slate-500 transition hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-700 dark:hover:text-slate-300"
              >
                <Plus className="size-3.5" /> Lägg till lektion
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
function PassCard({ pass, colors }: { pass: SchedulePass; colors: ScheduleColors }) {
  const params = new URLSearchParams({ datum: pass.date, tid: pass.start, langd: String(pass.minutes), titel: pass.title });
  if (pass.subjectId) params.set("amne", pass.subjectId);
  if (pass.className) params.set("klass", pass.className);
  const style = passStyle(pass.title, pass.className, colors);
  return (
    <Link
      href={`/lektioner/ny?${params}`}
      title="Inte planerad än. Klicka för att planera lektionen."
      className={cn("relative block overflow-hidden rounded-xl py-2 pl-3.5 pr-2.5 text-xs ring-1 transition hover:brightness-95 dark:hover:brightness-125", style.card)}
    >
      <span className={cn("absolute inset-y-0 left-0 w-1 opacity-50", style.bar)} />
      <PlanMark state="empty" className="absolute right-1.5 top-1.5" />
      <div className="flex items-center gap-1 text-slate-500 dark:text-slate-400">
        <CalendarClock className="size-3.5 shrink-0" /> {pass.start}–{pass.end}
      </div>
      <div className="mt-0.5 font-medium text-slate-700 dark:text-slate-200">{pass.title}</div>
      {pass.details.length > 0 && <div className="truncate text-slate-500 dark:text-slate-400">{pass.details.join(" · ")}</div>}
      <div className="mt-1 flex items-center gap-1 font-medium text-accent-600 dark:text-accent-400"><Plus className="size-3" /> Planera</div>
    </Link>
  );
}

type WeekLesson = Awaited<ReturnType<typeof getLessons>>[number];

/** Passet i schemat som lektionen planerades från (samma dag och starttid). */
function passFor(lesson: WeekLesson, all: SchedulePass[]) {
  return all.find((p) => p.date === lesson.lesson_date && p.start === lesson.start_time?.slice(0, 5));
}

/**
 * En planerad lektion som hör till ett pass i schemat. Ser ut som passet (tid, ämne, klass, lärare, sal) så att
 * schemat är lika lätt att läsa före och efter planeringen, men med bock i hörnet och lektionens rubrik.
 */
function PlannedPassCard({ lesson, pass, colors }: { lesson: WeekLesson; pass: SchedulePass; colors: ScheduleColors }) {
  const style = passStyle(pass.title, pass.className, colors);
  const state = lessonPlanState(lesson);
  return (
    <Link
      href={`/lektioner/${lesson.id}`}
      title="Planerad. Klicka för att öppna lektionen."
      className={cn(
        "relative block overflow-hidden rounded-xl py-2 pl-3.5 pr-2.5 text-xs shadow-sm ring-1 transition hover:brightness-95 dark:hover:brightness-125",
        style.card,
        state === "cancelled" && "opacity-60",
      )}
    >
      <span className={cn("absolute inset-y-0 left-0 w-1", style.bar)} />
      <PlanMark state={state} className="absolute right-1.5 top-1.5" />
      <div className="flex items-center gap-1 pr-5 text-slate-500 dark:text-slate-400">
        <CalendarClock className="size-3.5 shrink-0" /> {pass.start}–{pass.end}
      </div>
      <div className="mt-0.5 font-medium text-slate-700 dark:text-slate-200">{pass.title}</div>
      {pass.details.length > 0 && <div className="truncate text-slate-500 dark:text-slate-400">{pass.details.join(" · ")}</div>}
      <div className={cn("mt-1 line-clamp-2 font-semibold text-slate-900 dark:text-slate-100", state === "cancelled" && "line-through")}>{lesson.title}</div>
    </Link>
  );
}

/** Klassens färg på en planerad lektion när schemat färgas efter klass (annars ämnets färg). */
function lessonBorder(lesson: Awaited<ReturnType<typeof getLessons>>[number], colors: ScheduleColors) {
  const first = lesson.classes?.[0]?.name;
  return colors.by === "class" && first ? CLASS_COLORS[classColorKey(first, colors.classColors)].border : undefined;
}

function ScheduleNotice() {
  return (
    <p className="mb-3 text-sm text-slate-500 dark:text-slate-400">
      <CalendarClock className="mr-1 inline size-4 align-text-bottom" />
      Vill du se dina lektionstider här? Bygg ditt schema under{" "}
      <Link href="/skapa-schema" className="font-medium text-accent-600 dark:text-accent-400 hover:underline">Skapa schema</Link>.
    </p>
  );
}
