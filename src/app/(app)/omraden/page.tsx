import { CalendarRange, Plus } from "lucide-react";
import { countLessonsByArea, getAreas, getSubjects } from "@/lib/data";
import { todayISO } from "@/lib/dates";
import { ButtonLink, EmptyState, PageHeader, cn } from "@/components/ui";
import { AreaCard } from "@/components/area-card";
import Link from "next/link";

export const metadata = { title: "Områdesplaneringar" };

export default async function AreasPage({ searchParams }: PageProps<"/omraden">) {
  const sp = await searchParams;
  const subjectFilter = typeof sp.amne === "string" ? sp.amne : null;
  const [areas, counts, subjects] = await Promise.all([getAreas(), countLessonsByArea(), getSubjects()]);
  const today = todayISO();
  const filtered = subjectFilter ? areas.filter((a) => a.subject_id === subjectFilter) : areas;

  const groups = [
    { title: "Pågående", items: filtered.filter((a) => a.status !== "klar" && a.start_date <= today && a.end_date >= today) },
    { title: "Kommande", items: filtered.filter((a) => a.status !== "klar" && a.start_date > today) },
    { title: "Avslutade", items: filtered.filter((a) => a.status === "klar" || a.end_date < today).reverse() },
  ];

  return (
    <>
      <PageHeader
        title="Områdesplaneringar"
        description="Arbetsområden med tidsram, mål och koppling till kursplanen."
        actions={<ButtonLink href="/omraden/ny"><Plus className="size-4" /> Ny områdesplanering</ButtonLink>}
      />

      {subjects.length > 1 && (
        <div className="mb-6 flex flex-wrap gap-2">
          <Link href="/omraden" className={cn("rounded-full px-3 py-1 text-sm ring-1", !subjectFilter ? "bg-slate-900 text-white ring-slate-900 dark:bg-slate-100 dark:text-slate-900 dark:ring-slate-100" : "bg-white dark:bg-slate-900 ring-slate-200 dark:ring-slate-800 hover:ring-slate-300 dark:hover:ring-slate-700")}>
            Alla
          </Link>
          {subjects.map((s) => (
            <Link
              key={s.id}
              href={`/omraden?amne=${s.id}`}
              className={cn("rounded-full px-3 py-1 text-sm ring-1", subjectFilter === s.id ? "bg-slate-900 text-white ring-slate-900 dark:bg-slate-100 dark:text-slate-900 dark:ring-slate-100" : "bg-white dark:bg-slate-900 ring-slate-200 dark:ring-slate-800 hover:ring-slate-300 dark:hover:ring-slate-700")}
            >
              {s.name} {s.grade_span.replace("-", "–")}
            </Link>
          ))}
        </div>
      )}

      {filtered.length === 0 ? (
        <EmptyState
          icon={<CalendarRange className="size-5" />}
          title="Inga områdesplaneringar än"
          description="En områdesplanering beskriver ett arbetsområde under några veckor – med mål, bedömning och lektioner."
          action={<ButtonLink href="/omraden/ny"><Plus className="size-4" /> Skapa den första</ButtonLink>}
        />
      ) : (
        <div className="space-y-10">
          {groups.map((g) =>
            g.items.length ? (
              <section key={g.title}>
                <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-400 dark:text-slate-500">
                  {g.title} <span className="font-normal">({g.items.length})</span>
                </h2>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {g.items.map((a) => <AreaCard key={a.id} area={a} lessonCount={counts.get(a.id) ?? 0} />)}
                </div>
              </section>
            ) : null,
          )}
        </div>
      )}
    </>
  );
}
