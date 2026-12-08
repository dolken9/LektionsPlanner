import Link from "next/link";
import { ChevronLeft, ChevronRight, Layers, Plus } from "lucide-react";
import { getAreas, getBlocks } from "@/lib/data";
import { formatRange, schoolYear, termOf, todayISO } from "@/lib/dates";
import { ButtonLink, EmptyState, PageHeader, buttonClass, Card } from "@/components/ui";
import { Timeline, type TimelineRow } from "@/components/timeline";
import { ColorDot, GradeTag, SubjectTag } from "@/components/bits";

export const metadata = { title: "Blockplanering" };

export default async function BlocksPage({ searchParams }: PageProps<"/block">) {
  const sp = await searchParams;
  const today = todayISO();
  const startYear = typeof sp.lasar === "string" && /^\d{4}$/.test(sp.lasar) ? Number(sp.lasar) : schoolYear(today).startYear;
  const sy = schoolYear(`${startYear}-09-01`);
  const [blocks, areas] = await Promise.all([getBlocks(), getAreas()]);

  const inYear = blocks.filter((b) => b.end_date >= sy.start && b.start_date <= sy.end);
  const rows: TimelineRow[] = inYear.map((b) => ({
    key: b.id,
    label: (
      <Link href={`/block/${b.id}`} className="flex min-w-0 items-center gap-2 hover:text-indigo-700 dark:hover:text-indigo-300">
        <ColorDot colorKey={b.color} className="shrink-0" />
        <span className="truncate">{b.title}</span>
      </Link>
    ),
    items: [
      { id: b.id, href: `/block/${b.id}`, title: b.title, start: b.start_date, end: b.end_date, color: b.color, kind: "block" as const },
      ...areas
        .filter((a) => a.block_id === b.id)
        .map((a) => ({ id: a.id, href: `/omraden/${a.id}`, title: a.title, start: a.start_date, end: a.end_date, color: b.color, kind: "area" as const })),
    ],
  }));
  const standalone = areas.filter((a) => !a.block_id && a.end_date >= sy.start && a.start_date <= sy.end);
  if (standalone.length) {
    rows.push({
      key: "fristaende",
      label: <span className="text-slate-500 dark:text-slate-400">Fristående områden</span>,
      items: standalone.map((a) => ({ id: a.id, href: `/omraden/${a.id}`, title: a.title, start: a.start_date, end: a.end_date, color: a.subject?.color ?? "slate", kind: "area" as const })),
    });
  }

  const ht = termOf(`${sy.startYear}-09-01`);
  const vt = termOf(`${sy.startYear + 1}-02-01`);

  return (
    <>
      <PageHeader
        title="Blockplanering"
        description="Läsårets stora linjer. Ett block kan sträcka sig över flera terminer och innehålla flera områdesplaneringar."
        actions={<ButtonLink href={`/block/ny?start=${ht.start > today ? ht.start : today}`}><Plus className="size-4" /> Nytt block</ButtonLink>}
      />

      <div className="mb-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Link href={`/block?lasar=${startYear - 1}`} className={buttonClass({ variant: "secondary", size: "sm" })} aria-label="Föregående läsår">
            <ChevronLeft className="size-4" />
          </Link>
          <Link href={`/block?lasar=${startYear + 1}`} className={buttonClass({ variant: "secondary", size: "sm" })} aria-label="Nästa läsår">
            <ChevronRight className="size-4" />
          </Link>
        </div>
        <div className="text-lg font-semibold">
          Läsåret {sy.label} <span className="text-sm font-normal text-slate-500 dark:text-slate-400">· {ht.label} och {vt.label}</span>
        </div>
      </div>

      <Card className="mb-8 p-5">
        {rows.length === 0 ? (
          <EmptyState
            icon={<Layers className="size-5" />}
            title="Inga block det här läsåret"
            description="Skapa ett block, t.ex. ”Ekologi HT” eller ”Demokrati och samhälle – hela läsåret”."
            action={<ButtonLink href="/block/ny" size="sm"><Plus className="size-4" /> Nytt block</ButtonLink>}
          />
        ) : (
          <Timeline start={sy.start} end={sy.end} rows={rows} />
        )}
      </Card>

      {inYear.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {inYear.map((b) => {
            const n = areas.filter((a) => a.block_id === b.id).length;
            const terms = new Set([termOf(b.start_date).label, termOf(b.end_date).label]);
            return (
              <Link key={b.id} href={`/block/${b.id}`} className="group rounded-2xl bg-white dark:bg-slate-900 p-5 shadow-sm ring-1 ring-slate-200 dark:ring-slate-800 transition hover:shadow-md hover:ring-indigo-300 dark:hover:ring-indigo-500/50">
                <div className="flex items-center gap-2">
                  <ColorDot colorKey={b.color} />
                  <h3 className="font-semibold group-hover:text-indigo-700 dark:group-hover:text-indigo-300">{b.title}</h3>
                </div>
                <div className="mt-1 text-sm text-slate-500 dark:text-slate-400">{formatRange(b.start_date, b.end_date)} · {[...terms].join(" – ")}</div>
                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <SubjectTag subject={b.subject} />
                  <GradeTag grade={b.grade} />
                  <span className="ml-auto text-xs text-slate-400 dark:text-slate-500">{n} områden</span>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </>
  );
}
