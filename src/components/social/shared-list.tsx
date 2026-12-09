import Link from "next/link";
import { BookOpenCheck, CalendarRange, Layers, X } from "lucide-react";
import type { SharedPlanning } from "@/lib/social";
import { TYPE_LABEL, sharedHref, type PlanningType } from "@/lib/social-shared";
import { formatRange, formatWeekday } from "@/lib/dates";
import { Badge } from "@/components/ui";
import { ActionButton } from "@/components/action-buttons";
import { unshare } from "@/app/(app)/social-actions";

export const TYPE_ICON: Record<PlanningType, typeof Layers> = { block: Layers, area: CalendarRange, lesson: BookOpenCheck };

export function SharedList({ shares, me }: { shares: SharedPlanning[]; me: string }) {
  if (!shares.length) {
    return <p className="px-5 py-6 text-center text-sm text-slate-500 dark:text-slate-400">Inga delade planeringar än.</p>;
  }
  return (
    <ul className="divide-y divide-slate-100 dark:divide-slate-800">
      {shares.map((s) => {
        const type = s.item_type as PlanningType;
        const Icon = TYPE_ICON[type] ?? Layers;
        return (
          <li key={s.share_id} className="flex items-center gap-2 px-4 py-3">
            <Link href={sharedHref(type, s.item_id)} className="flex min-w-0 flex-1 items-center gap-3 hover:text-indigo-700 dark:hover:text-indigo-300">
              <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400">
                <Icon className="size-4" />
              </span>
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-medium">{s.title}</div>
                <div className="truncate text-xs text-slate-500 dark:text-slate-400">
                  {TYPE_LABEL[type]} · {type === "lesson" ? formatWeekday(s.start_date) : formatRange(s.start_date, s.end_date)} ·{" "}
                  {s.owner_id === me ? "din" : s.owner_name}
                </div>
              </div>
              <Badge className={s.can_edit ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300" : undefined}>
                {s.can_edit ? "Samplanering" : "Läsa"}
              </Badge>
            </Link>
            {s.shared_by === me && (
              <ActionButton variant="ghost" action={unshare.bind(null, s.share_id)}>
                <X className="size-4" />
                <span className="sr-only">Sluta dela</span>
              </ActionButton>
            )}
          </li>
        );
      })}
    </ul>
  );
}
