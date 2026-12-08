import Link from "next/link";
import { Layers } from "lucide-react";
import type { AreaWithRefs } from "@/lib/data";
import { AREA_STATUS } from "@/lib/constants";
import { formatRange } from "@/lib/dates";
import { Badge } from "@/components/ui";
import { GradeTag, SubjectTag } from "@/components/bits";

export function AreaCard({ area, lessonCount }: { area: AreaWithRefs; lessonCount?: number }) {
  const status = AREA_STATUS[area.status as keyof typeof AREA_STATUS];
  return (
    <Link
      href={`/omraden/${area.id}`}
      className="group flex flex-col rounded-2xl bg-white dark:bg-slate-900 p-5 shadow-sm ring-1 ring-slate-200 dark:ring-slate-800 transition hover:shadow-md hover:ring-indigo-300 dark:hover:ring-indigo-500/50"
    >
      <div className="flex items-start justify-between gap-3">
        <h3 className="font-semibold text-slate-900 dark:text-slate-100 group-hover:text-indigo-700 dark:group-hover:text-indigo-300">{area.title}</h3>
        <Badge className={status?.cls}>{status?.label}</Badge>
      </div>
      <div className="mt-1 text-sm text-slate-500 dark:text-slate-400">{formatRange(area.start_date, area.end_date)}</div>
      {area.description && <p className="mt-3 line-clamp-2 text-sm text-slate-600 dark:text-slate-400">{area.description}</p>}
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <SubjectTag subject={area.subject} />
        <GradeTag grade={area.grade} />
        {area.block && (
          <span className="inline-flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
            <Layers className="size-3" /> {area.block.title}
          </span>
        )}
        {lessonCount !== undefined && <span className="ml-auto text-xs text-slate-400 dark:text-slate-500">{lessonCount} lektioner</span>}
      </div>
    </Link>
  );
}
