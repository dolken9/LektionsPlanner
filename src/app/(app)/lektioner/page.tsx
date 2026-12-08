import Link from "next/link";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { getLessons } from "@/lib/data";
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
  const lessons = await getLessons({ from: monday, to: sunday });
  const hasWeekend = lessons.some((l) => l.lesson_date > addDays(monday, 4));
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

      <div className={cn("grid gap-3", hasWeekend ? "md:grid-cols-7" : "md:grid-cols-5")}>
        {days.map((d) => {
          const list = lessons.filter((l) => l.lesson_date === d);
          const isToday = d === today;
          return (
            <div key={d} className={cn("flex min-h-48 flex-col rounded-2xl p-2.5 ring-1", isToday ? "bg-indigo-50/60 dark:bg-indigo-500/10 ring-indigo-200 dark:ring-indigo-500/30" : "bg-white dark:bg-slate-900 ring-slate-200 dark:ring-slate-800")}>
              <div className="mb-2 flex items-baseline justify-between px-1">
                <span className={cn("text-sm font-semibold capitalize", isToday ? "text-indigo-700 dark:text-indigo-300" : "text-slate-700 dark:text-slate-300")}>{weekdayShort(d).replace(".", "")}</span>
                <span className={cn("text-xs", isToday ? "font-semibold text-indigo-700 dark:text-indigo-300" : "text-slate-400 dark:text-slate-500")}>{formatShort(d)}</span>
              </div>
              <div className="flex-1 space-y-2">
                {list.map((l) => <LessonCard key={l.id} lesson={l} compact />)}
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
      {lessons.length === 0 && (
        <p className="mt-6 text-center text-sm text-slate-500 dark:text-slate-400">Inga lektioner planerade den här veckan.</p>
      )}
    </>
  );
}
