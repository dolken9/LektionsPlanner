import Link from "next/link";
import { CalendarClock } from "lucide-react";
import type { LessonWithRefs } from "@/lib/data";
import type { SchedulePass } from "@/lib/schedule";
import { passStyle, type ScheduleColors } from "@/lib/class-colors";
import { PlanMark, lessonPlanState } from "@/components/lesson-card";
import { cn } from "@/components/ui";

/** Passet i schemat som lektionen planerades från (samma dag och starttid). */
export function passFor(lesson: Pick<LessonWithRefs, "lesson_date" | "start_time">, all: SchedulePass[]) {
  return all.find((p) => p.date === lesson.lesson_date && p.start === lesson.start_time?.slice(0, 5));
}

/**
 * Ett pass i schemat: tid, ämne och detaljer (klass, lärare, sal) i passets färg. Planerade och oplanerade pass
 * ser likadana ut, bara markeringen i hörnet skiljer: bock när lektionen är planerad, tom ring annars.
 */
function ScheduleCard({
  pass,
  colors,
  href,
  title,
  state,
}: {
  pass: SchedulePass;
  colors: ScheduleColors;
  href: string;
  title: string;
  state: Parameters<typeof PlanMark>[0]["state"];
}) {
  const style = passStyle(pass.title, pass.className, colors);
  return (
    <Link
      href={href}
      title={title}
      className={cn(
        "relative block overflow-hidden rounded-xl py-2 pl-3.5 pr-2.5 text-xs ring-1 transition hover:brightness-95 dark:hover:brightness-125",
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
    </Link>
  );
}

/** Ett pass som ännu inte är planerat. Klick skapar en lektion med tid, längd, ämne och klass ifyllda. */
export function PassCard({ pass, colors }: { pass: SchedulePass; colors: ScheduleColors }) {
  const params = new URLSearchParams({ datum: pass.date, tid: pass.start, langd: String(pass.minutes), titel: pass.title });
  if (pass.subjectId) params.set("amne", pass.subjectId);
  if (pass.className) params.set("klass", pass.className);
  return <ScheduleCard pass={pass} colors={colors} href={`/lektioner/ny?${params}`} title="Inte planerad än. Klicka för att planera lektionen." state="empty" />;
}

/** En planerad lektion som hör till ett pass i schemat. */
export function PlannedPassCard({ lesson, pass, colors }: { lesson: LessonWithRefs; pass: SchedulePass; colors: ScheduleColors }) {
  return <ScheduleCard pass={pass} colors={colors} href={`/lektioner/${lesson.id}`} title={`Planerad: ${lesson.title}`} state={lessonPlanState(lesson)} />;
}
