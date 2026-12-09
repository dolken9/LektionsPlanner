import Link from "next/link";
import { Share2 } from "lucide-react";
import { getSharedWithMe } from "@/lib/social";
import { TYPE_LABEL, sharedHref, type PlanningType } from "@/lib/social-shared";
import { formatRange, formatWeekday } from "@/lib/dates";
import { Badge, Card, EmptyState, PageHeader } from "@/components/ui";
import { TYPE_ICON } from "@/components/social/shared-list";

export const metadata = { title: "Delat med mig" };

export default async function SharedWithMePage() {
  const shares = await getSharedWithMe();
  // Samma planering kan vara delad i flera grupper: visa den en gång.
  const seen = new Set<string>();
  const unique = shares.filter((s) => {
    const k = `${s.item_type}:${s.item_id}`;
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });

  return (
    <>
      <PageHeader title="Delat med mig" description="Planeringar som vänner och grupper har delat med dig." />
      {unique.length === 0 ? (
        <EmptyState icon={<Share2 className="size-5" />} title="Inget delat än" description="När en kollega delar en planering med dig eller i en av dina grupper syns den här." />
      ) : (
        <Card>
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {unique.map((s) => {
              const type = s.item_type as PlanningType;
              const Icon = TYPE_ICON[type];
              return (
                <li key={s.share_id}>
                  <Link href={sharedHref(type, s.item_id)} className="flex items-center gap-3 px-5 py-3 hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400">
                      <Icon className="size-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-medium">{s.title}</div>
                      <div className="truncate text-xs text-slate-500 dark:text-slate-400">
                        {TYPE_LABEL[type]} · {type === "lesson" ? formatWeekday(s.start_date) : formatRange(s.start_date, s.end_date)} · {s.owner_name} · via {s.chat_title}
                      </div>
                    </div>
                    <Badge className={s.can_edit ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300" : undefined}>
                      {s.can_edit ? "Samplanering" : "Läsa"}
                    </Badge>
                  </Link>
                </li>
              );
            })}
          </ul>
        </Card>
      )}
    </>
  );
}
