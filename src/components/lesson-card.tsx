import Link from "next/link";
import { Clock } from "lucide-react";
import type { LessonWithRefs } from "@/lib/data";
import { color, LESSON_STATUS } from "@/lib/constants";
import { formatTime } from "@/lib/dates";
import { cn } from "@/components/ui";

export function LessonCard({ lesson, compact = false }: { lesson: LessonWithRefs; compact?: boolean }) {
  const c = color(lesson.subject?.color);
  const status = LESSON_STATUS[lesson.status as keyof typeof LESSON_STATUS];
  return (
    <Link
      href={`/lektioner/${lesson.id}`}
      className={cn(
        "group block rounded-lg border-l-[3px] bg-white px-3 py-2 shadow-sm ring-1 ring-slate-200 transition hover:shadow-md hover:ring-slate-300",
        c.border,
        lesson.status === "installd" && "opacity-60",
      )}
    >
      <div className="flex items-center gap-1.5 text-xs text-slate-500">
        {lesson.start_time && (
          <span className="inline-flex items-center gap-1">
            <Clock className="size-3" />
            {formatTime(lesson.start_time)}
          </span>
        )}
        {lesson.subject && <span className="truncate">{lesson.subject.name}</span>}
      </div>
      <div className={cn("mt-0.5 text-sm font-medium text-slate-900 group-hover:text-indigo-700", compact ? "line-clamp-2" : "", lesson.status === "installd" && "line-through")}>
        {lesson.title}
      </div>
      {!compact && lesson.area && <div className="mt-0.5 truncate text-xs text-slate-500">{lesson.area.title}</div>}
      {lesson.status !== "planerad" && !compact && (
        <span className={cn("mt-1.5 inline-flex rounded-full px-2 py-0.5 text-[11px] font-medium", status?.cls)}>{status?.label}</span>
      )}
    </Link>
  );
}
