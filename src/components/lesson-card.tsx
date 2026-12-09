import Link from "next/link";
import { Check, Clock, X } from "lucide-react";
import type { LessonWithRefs } from "@/lib/data";
import { color, LESSON_STATUS } from "@/lib/constants";
import { formatTime } from "@/lib/dates";
import { cn } from "@/components/ui";

/**
 * Liten markering i kortets hörn så att man ser direkt i schemat vad som är klart:
 * fylld bock = planerad, grön bock = genomförd, tom ring = pass i schemat som inte är planerat än.
 */
export function PlanMark({ state, className, small = false }: { state: "planned" | "done" | "empty" | "cancelled"; className?: string; small?: boolean }) {
  const base = cn("grid shrink-0 place-items-center rounded-full", small ? "size-3.5 [&_svg]:size-2.5" : "size-[18px]");
  switch (state) {
    case "done":
      return <span title="Genomförd" aria-label="Genomförd" className={cn(base, "bg-emerald-500 text-white", className)}><Check className="size-3" strokeWidth={3.5} /></span>;
    case "planned":
      return <span title="Planerad" aria-label="Planerad" className={cn(base, "bg-accent-600 text-white dark:bg-accent-400 dark:text-slate-950", className)}><Check className="size-3" strokeWidth={3.5} /></span>;
    case "cancelled":
      return <span title="Inställd" aria-label="Inställd" className={cn(base, "bg-slate-300 text-white dark:bg-slate-600", className)}><X className="size-3" strokeWidth={3.5} /></span>;
    default:
      return <span title="Inte planerad" aria-label="Inte planerad" className={cn(base, "ring-[1.5px] ring-inset ring-slate-400/70 dark:ring-slate-500", className)} />;
  }
}

export function lessonPlanState(lesson: LessonWithRefs) {
  if (lesson.status === "genomford") return "done" as const;
  if (lesson.status === "installd") return "cancelled" as const;
  return "planned" as const;
}

/** `borderClass` ersätter ämnesfärgen på kanten, t.ex. med klassens färg i schemat. */
export function LessonCard({ lesson, compact = false, borderClass }: { lesson: LessonWithRefs; compact?: boolean; borderClass?: string }) {
  const c = color(lesson.subject?.color);
  const status = LESSON_STATUS[lesson.status as keyof typeof LESSON_STATUS];
  return (
    <Link
      href={`/lektioner/${lesson.id}`}
      className={cn(
        "group relative block rounded-lg border-l-[3px] bg-white dark:bg-slate-900 px-3 py-2 shadow-sm ring-1 ring-slate-200 dark:ring-slate-800 transition hover:shadow-md hover:ring-slate-300 dark:hover:ring-slate-700",
        borderClass ?? c.border,
        lesson.status === "installd" && "opacity-60",
      )}
    >
      <PlanMark state={lessonPlanState(lesson)} className="absolute right-1.5 top-1.5" />
      <div className="flex items-center gap-1.5 pr-5 text-xs text-slate-500 dark:text-slate-400">
        {lesson.start_time && (
          <span className="inline-flex items-center gap-1">
            <Clock className="size-3" />
            {formatTime(lesson.start_time)}
            {lesson.duration_minutes ? `–${endTime(lesson.start_time, lesson.duration_minutes)}` : ""}
          </span>
        )}
        {lesson.subject && <span className="truncate">{lesson.subject.name}</span>}
        {lesson.classes?.length > 0 && <span className="shrink-0 font-semibold text-slate-600 dark:text-slate-300">{lesson.classes.map((c) => c.name).join(", ")}</span>}
      </div>
      <div className={cn("mt-0.5 text-sm font-medium text-slate-900 dark:text-slate-100 group-hover:text-accent-700 dark:group-hover:text-accent-300", compact ? "line-clamp-2" : "", lesson.status === "installd" && "line-through")}>
        {lesson.title}
      </div>
      {!compact && lesson.area && <div className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400">{lesson.area.title}</div>}
      {lesson.status !== "planerad" && !compact && (
        <span className={cn("mt-1.5 inline-flex rounded-full px-2 py-0.5 text-[11px] font-medium", status?.cls)}>{status?.label}</span>
      )}
    </Link>
  );
}

/** Sluttid utifrån starttid och längd, t.ex. "08:30" + 60 min = "09:30". */
function endTime(start: string, minutes: number) {
  const [h, m] = start.slice(0, 5).split(":").map(Number);
  const total = h * 60 + m + minutes;
  return `${String(Math.floor(total / 60) % 24).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}
