import Link from "next/link";
import { Clock } from "lucide-react";
import type { LessonWithRefs } from "@/lib/data";
import { color, LESSON_STATUS } from "@/lib/constants";
import { formatTime } from "@/lib/dates";
import { cn } from "@/components/ui";

/** `borderClass` ersätter ämnesfärgen på kanten, t.ex. med klassens färg i schemat. */
export function LessonCard({ lesson, compact = false, borderClass }: { lesson: LessonWithRefs; compact?: boolean; borderClass?: string }) {
  const c = color(lesson.subject?.color);
  const status = LESSON_STATUS[lesson.status as keyof typeof LESSON_STATUS];
  return (
    <Link
      href={`/lektioner/${lesson.id}`}
      className={cn(
        "group block rounded-lg border-l-[3px] bg-white dark:bg-slate-900 px-3 py-2 shadow-sm ring-1 ring-slate-200 dark:ring-slate-800 transition hover:shadow-md hover:ring-slate-300 dark:hover:ring-slate-700",
        borderClass ?? c.border,
        lesson.status === "installd" && "opacity-60",
      )}
    >
      <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
        {lesson.start_time && (
          <span className="inline-flex items-center gap-1">
            <Clock className="size-3" />
            {formatTime(lesson.start_time)}
          </span>
        )}
        {lesson.subject && <span className="truncate">{lesson.subject.name}</span>}
        {lesson.classes?.length > 0 && <span className="shrink-0 font-semibold text-slate-600 dark:text-slate-300">{lesson.classes.map((c) => c.name).join(", ")}</span>}
      </div>
      <div className={cn("mt-0.5 text-sm font-medium text-slate-900 dark:text-slate-100 group-hover:text-indigo-700 dark:group-hover:text-indigo-300", compact ? "line-clamp-2" : "", lesson.status === "installd" && "line-through")}>
        {lesson.title}
      </div>
      {!compact && lesson.area && <div className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400">{lesson.area.title}</div>}
      {lesson.status !== "planerad" && !compact && (
        <span className={cn("mt-1.5 inline-flex rounded-full px-2 py-0.5 text-[11px] font-medium", status?.cls)}>{status?.label}</span>
      )}
    </Link>
  );
}
