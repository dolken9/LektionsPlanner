import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, BookOpenCheck, CalendarRange, Layers, Plus } from "lucide-react";
import { getAreas, getBlocks, getLessons, getProfile, countLessonsByArea } from "@/lib/data";
import { addDays, daysBetween, formatRange, formatWeekday, isoWeek, schoolYear, startOfWeek, todayISO } from "@/lib/dates";
import { ButtonLink, Card, CardHeader, EmptyState } from "@/components/ui";
import { LessonCard } from "@/components/lesson-card";
import { SubjectTag } from "@/components/bits";
import { Timeline, type TimelineRow } from "@/components/timeline";
import { color } from "@/lib/constants";

export const metadata = { title: "Översikt" };

function greeting() {
  const h = Number(new Intl.DateTimeFormat("sv-SE", { hour: "numeric", timeZone: "Europe/Stockholm" }).format(new Date()));
  if (h < 10) return "God morgon";
  if (h < 18) return "Hej";
  return "God kväll";
}

export default async function OverviewPage() {
  const { profile } = await getProfile();
  if (profile && !profile.onboarded) redirect("/kom-igang");

  const today = todayISO();
  const week = startOfWeek(today);
  const sy = schoolYear(today);
  const [lessons, areas, blocks, counts] = await Promise.all([
    getLessons({ from: today, to: addDays(today, 13), limit: 40 }),
    getAreas(),
    getBlocks(),
    countLessonsByArea(),
  ]);

  const todays = lessons.filter((l) => l.lesson_date === today);
  const upcoming = lessons.filter((l) => l.lesson_date > today).slice(0, 8);
  const activeAreas = areas.filter((a) => a.start_date <= today && a.end_date >= today && a.status !== "klar");
  const nextAreas = areas.filter((a) => a.start_date > today).slice(0, 3);

  const yearBlocks = blocks.filter((b) => b.end_date >= sy.start && b.start_date <= sy.end);
  const yearAreas = areas.filter((a) => a.end_date >= sy.start && a.start_date <= sy.end);
  const rowMap = new Map<string, TimelineRow>();
  const rowFor = (subject: (typeof areas)[number]["subject"]) => {
    const key = subject?.id ?? "none";
    if (!rowMap.has(key))
      rowMap.set(key, {
        key,
        label: subject ? <SubjectTag subject={subject} /> : <span className="text-slate-500 dark:text-slate-400">Övrigt</span>,
        items: [],
      });
    return rowMap.get(key)!;
  };
  yearBlocks.forEach((b) =>
    rowFor(b.subject).items.push({ id: b.id, href: `/block/${b.id}`, title: b.title, start: b.start_date, end: b.end_date, color: b.color, kind: "block" }),
  );
  yearAreas.forEach((a) =>
    rowFor(a.subject).items.push({
      id: a.id,
      href: `/omraden/${a.id}`,
      title: a.title,
      start: a.start_date,
      end: a.end_date,
      color: a.subject?.color ?? a.block?.color ?? "slate",
      kind: "area",
    }),
  );
  const rows = [...rowMap.values()];
  const name = profile?.full_name?.split(" ")[0];

  return (
    <>
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-accent-600 dark:text-accent-400">
            {formatWeekday(today)} · vecka {isoWeek(today)}
          </p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight">
            {greeting()}
            {name ? `, ${name}` : ""}!
          </h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <ButtonLink href="/block/ny" variant="secondary"><Layers className="size-4" /> Nytt block</ButtonLink>
          <ButtonLink href="/omraden/ny" variant="secondary"><CalendarRange className="size-4" /> Ny områdesplanering</ButtonLink>
          <ButtonLink href={`/lektioner/ny?datum=${today}`}><Plus className="size-4" /> Ny lektion</ButtonLink>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader
            title="Idag"
            description={todays.length ? `${todays.length} lektion${todays.length > 1 ? "er" : ""}` : undefined}
            action={<Link href={`/lektioner?vecka=${week}`} className="text-sm font-medium text-accent-600 dark:text-accent-400 hover:text-accent-500 dark:hover:text-accent-400">Veckovy →</Link>}
          />
          <div className="p-5">
            {todays.length === 0 ? (
              <EmptyState
                icon={<BookOpenCheck className="size-5" />}
                title="Inga lektioner idag"
                description="Planera dagens eller kommande lektioner så dyker de upp här."
                action={<ButtonLink href={`/lektioner/ny?datum=${today}`} size="sm"><Plus className="size-4" /> Planera lektion</ButtonLink>}
              />
            ) : (
              <div className="grid gap-2 sm:grid-cols-2">{todays.map((l) => <LessonCard key={l.id} lesson={l} />)}</div>
            )}
            {upcoming.length > 0 && (
              <div className="mt-6">
                <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400 dark:text-slate-500">Kommande</h3>
                <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                  {upcoming.map((l) => (
                    <li key={l.id}>
                      <Link href={`/lektioner/${l.id}`} className="flex items-center gap-3 py-2.5 text-sm hover:text-accent-700 dark:hover:text-accent-300">
                        <span className={`size-2 shrink-0 rounded-full ${color(l.subject?.color).dot}`} />
                        <span className="w-28 shrink-0 text-slate-500 dark:text-slate-400">{formatWeekday(l.lesson_date).split(" ").slice(0, 2).join(" ")}</span>
                        <span className="truncate font-medium">{l.title}</span>
                        <span className="ml-auto hidden truncate text-xs text-slate-400 dark:text-slate-500 sm:block">{l.area?.title}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </Card>

        <Card>
          <CardHeader title="Pågående områden" action={<Link href="/omraden" className="text-sm font-medium text-accent-600 dark:text-accent-400 hover:text-accent-500 dark:hover:text-accent-400">Alla →</Link>} />
          <div className="space-y-3 p-5">
            {activeAreas.length === 0 && nextAreas.length === 0 && (
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Inga aktiva områdesplaneringar.{" "}
                <Link href="/omraden/ny" className="font-medium text-accent-600 dark:text-accent-400">Skapa en</Link>
              </p>
            )}
            {activeAreas.map((a) => {
              const total = Math.max(daysBetween(a.start_date, a.end_date), 1);
              const progress = Math.min(100, Math.round((daysBetween(a.start_date, today) / total) * 100));
              return (
                <Link key={a.id} href={`/omraden/${a.id}`} className="block rounded-xl p-3 ring-1 ring-slate-200 dark:ring-slate-800 transition hover:ring-accent-300 dark:hover:ring-accent-500/50">
                  <div className="flex items-start justify-between gap-2">
                    <div className="font-medium">{a.title}</div>
                    <span className="shrink-0 text-xs text-slate-400 dark:text-slate-500">{counts.get(a.id) ?? 0} lekt.</span>
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <SubjectTag subject={a.subject} />
                    {formatRange(a.start_date, a.end_date)}
                  </div>
                  <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                    <div className={`h-full rounded-full ${color(a.subject?.color).bar}`} style={{ width: `${progress}%` }} />
                  </div>
                </Link>
              );
            })}
            {nextAreas.length > 0 && (
              <div className="pt-2">
                <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400 dark:text-slate-500">Härnäst</h3>
                {nextAreas.map((a) => (
                  <Link key={a.id} href={`/omraden/${a.id}`} className="flex items-center justify-between gap-2 py-1.5 text-sm hover:text-accent-700 dark:hover:text-accent-300">
                    <span className="truncate">{a.title}</span>
                    <span className="shrink-0 text-xs text-slate-400 dark:text-slate-500">{formatRange(a.start_date, a.end_date).split(" – ")[0]}</span>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </Card>
      </div>

      <Card className="mt-6">
        <CardHeader
          title={`Läsåret ${sy.label}`}
          description="Block (ljusa) och områdesplaneringar (fyllda) per ämne. Röd linje = idag."
          action={<Link href="/block" className="inline-flex items-center gap-1 text-sm font-medium text-accent-600 dark:text-accent-400 hover:text-accent-500 dark:hover:text-accent-400">Blockplanering <ArrowRight className="size-3.5" /></Link>}
        />
        <div className="p-5">
          {rows.length === 0 ? (
            <EmptyState
              icon={<Layers className="size-5" />}
              title="Läsåret är tomt än så länge"
              description="Börja med ett block för terminen eller lägg in en områdesplanering direkt."
              action={<ButtonLink href="/block/ny" size="sm"><Plus className="size-4" /> Skapa block</ButtonLink>}
            />
          ) : (
            <Timeline start={sy.start} end={sy.end} rows={rows} />
          )}
        </div>
      </Card>
    </>
  );
}
