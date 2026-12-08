import Link from "next/link";
import { addDays, daysBetween, monthShort, parseISO, toISO, todayISO, formatRange } from "@/lib/dates";
import { color } from "@/lib/constants";
import { cn } from "@/components/ui";

export type TimelineItem = {
  id: string;
  href: string;
  title: string;
  start: string;
  end: string;
  color: string;
  kind: "block" | "area";
};
export type TimelineRow = { key: string; label: React.ReactNode; items: TimelineItem[] };

function months(start: string, end: string) {
  const out: { iso: string; days: number }[] = [];
  const d = parseISO(start);
  d.setUTCDate(1);
  while (toISO(d) <= end) {
    const iso = toISO(d);
    const next = new Date(d);
    next.setUTCMonth(next.getUTCMonth() + 1);
    const from = iso < start ? start : iso;
    const toIso = addDays(toISO(next), -1);
    const to = toIso > end ? end : toIso;
    out.push({ iso, days: daysBetween(from, to) + 1 });
    d.setUTCMonth(d.getUTCMonth() + 1);
  }
  return out;
}

/** Gantt-liknande överblick över block och områdesplaneringar. */
export function Timeline({ start, end, rows }: { start: string; end: string; rows: TimelineRow[] }) {
  const total = daysBetween(start, end) + 1;
  const pct = (iso: string) => (Math.min(Math.max(daysBetween(start, iso), 0), total) / total) * 100;
  const today = todayISO();
  const showToday = today >= start && today <= end;
  const ms = months(start, end);

  return (
    <div className="overflow-x-auto">
      <div className="min-w-[720px]">
        <div className="flex border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
          <div className="w-40 shrink-0" />
          <div className="relative flex flex-1">
            {ms.map((m) => (
              <div key={m.iso} style={{ width: `${(m.days / total) * 100}%` }} className="border-l border-slate-100 dark:border-slate-800 px-1.5 py-2 capitalize">
                {monthShort(m.iso).replace(".", "")}
              </div>
            ))}
          </div>
        </div>
        {rows.map((row) => {
          const blocks = row.items.filter((i) => i.kind === "block");
          const areas = row.items.filter((i) => i.kind === "area");
          const lanes = [blocks, ...packLanes(areas)].filter((l) => l.length);
          return (
            <div key={row.key} className="flex border-b border-slate-100 dark:border-slate-800 last:border-0">
              <div className="flex w-40 shrink-0 items-start py-3 pr-3 text-sm font-medium text-slate-700 dark:text-slate-300">{row.label}</div>
              <div className="relative flex-1 py-2">
                <div className="pointer-events-none absolute inset-0 flex">
                  {ms.map((m) => (
                    <div key={m.iso} style={{ width: `${(m.days / total) * 100}%` }} className="border-l border-slate-100 dark:border-slate-800" />
                  ))}
                </div>
                {showToday && <div className="absolute inset-y-0 z-10 w-px bg-rose-400" style={{ left: `${pct(today)}%` }} />}
                <div className="relative space-y-1.5">
                  {lanes.length === 0 && <div className="h-7" />}
                  {lanes.map((lane, li) => (
                    <div key={li} className="relative h-7">
                      {lane.map((item) => {
                        const left = pct(item.start);
                        const width = Math.max(pct(addDays(item.end, 1)) - left, 1.2);
                        const c = color(item.color);
                        return (
                          <Link
                            key={item.id}
                            href={item.href}
                            title={`${item.title} · ${formatRange(item.start, item.end)}`}
                            style={{ left: `${left}%`, width: `${width}%` }}
                            className={cn(
                              "absolute inset-y-0 flex items-center truncate rounded-md px-2 text-xs font-medium transition hover:brightness-95",
                              item.kind === "block"
                                ? cn(c.soft, "ring-1 ring-inset")
                                : cn(c.bar, "text-white shadow-sm"),
                            )}
                          >
                            {item.title}
                          </Link>
                        );
                      })}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function packLanes(items: TimelineItem[]) {
  const lanes: TimelineItem[][] = [];
  for (const item of [...items].sort((a, b) => a.start.localeCompare(b.start))) {
    const lane = lanes.find((l) => l[l.length - 1].end < item.start);
    if (lane) lane.push(item);
    else lanes.push([item]);
  }
  return lanes;
}
