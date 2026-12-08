import Link from "next/link";
import { notFound } from "next/navigation";
import { ExternalLink } from "lucide-react";
import { fetchSyllabus, yearMatchesSpan } from "@/lib/skolverket";
import { GRADE_SPANS, SKOLVERKET_SUBJECTS, type GradeSpan } from "@/lib/constants";
import { Alert, Card, CardHeader, PageHeader, cn } from "@/components/ui";

export async function generateMetadata({ params }: PageProps<"/kursplaner/[code]">) {
  const { code } = await params;
  const s = SKOLVERKET_SUBJECTS.find((x) => x.code === code);
  return { title: s ? `Kursplan i ${s.name.toLowerCase()}` : "Kursplan" };
}

export default async function SyllabusPage({ params, searchParams }: PageProps<"/kursplaner/[code]">) {
  const { code } = await params;
  const sp = await searchParams;
  const known = SKOLVERKET_SUBJECTS.find((x) => x.code === code);
  if (!known) notFound();
  const span = GRADE_SPANS.includes(sp.stadium as GradeSpan) ? (sp.stadium as GradeSpan) : null;
  const syllabus = await fetchSyllabus(code);

  const tabs = [{ key: null, label: "Alla" }, ...GRADE_SPANS.map((s) => ({ key: s, label: s.replace("-", "–") }))];

  return (
    <>
      <PageHeader
        breadcrumb={<Link href="/kursplaner" className="hover:text-slate-700 dark:hover:text-slate-300">← Kursplaner</Link>}
        title={`Kursplan i ${known.name.toLowerCase()}`}
        description="Källa: Skolverkets öppna API (Syllabus)."
        actions={
          <div className="flex gap-1 rounded-lg bg-white dark:bg-slate-900 p-1 ring-1 ring-slate-200 dark:ring-slate-800">
            {tabs.map((t) => (
              <Link
                key={t.label}
                href={t.key ? `/kursplaner/${code}?stadium=${t.key}` : `/kursplaner/${code}`}
                className={cn("rounded-md px-3 py-1.5 text-sm font-medium", span === t.key ? "bg-indigo-600 text-white" : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800")}
              >
                {t.label}
              </Link>
            ))}
          </div>
        }
      />
      {!syllabus ? (
        <Alert>Kunde inte hämta kursplanen från Skolverket just nu. Försök igen om en stund.</Alert>
      ) : (
        <div className="grid gap-6 lg:grid-cols-5">
          <div className="space-y-6 lg:col-span-3">
            {syllabus.centralContents
              .filter((c) => yearMatchesSpan(c.year, span))
              .map((c) => (
                <Card key={c.year}>
                  <CardHeader title={`Centralt innehåll · ${c.title}`} />
                  <div className="space-y-5 p-5">
                    {c.sections.map((s) => (
                      <div key={s.heading}>
                        <h3 className="mb-1.5 font-medium">{s.heading}</h3>
                        <ul className="space-y-1.5">
                          {s.items.map((i) => (
                            <li key={i} className="flex gap-2 text-sm text-slate-700 dark:text-slate-300">
                              <span className="mt-2 size-1.5 shrink-0 rounded-full bg-indigo-400" />
                              {i}
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                </Card>
              ))}
            {syllabus.criteria
              .filter((c) => yearMatchesSpan(c.year, span))
              .map((y) => (
                <Card key={y.year}>
                  <CardHeader title={y.grades[0]?.grade === "G" ? `Kriterier för bedömning · åk ${y.year}` : `Betygskriterier · åk ${y.year}`} />
                  <div className="divide-y divide-slate-100 dark:divide-slate-800">
                    {y.grades.map((g) => (
                      <details key={g.grade} className="group px-5 py-3" open={g.grade === "E" || g.grade === "G"}>
                        <summary className="cursor-pointer list-none text-sm font-semibold text-slate-800 dark:text-slate-200">
                          <span className="mr-2 inline-grid size-6 place-items-center rounded-md bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300">{g.grade === "G" ? "✓" : g.grade}</span>
                          {g.title}
                        </summary>
                        <div className="prose-sv mt-3 text-sm text-slate-700 dark:text-slate-300" dangerouslySetInnerHTML={{ __html: g.paragraphs.map((p) => `<p>${p}</p>`).join("") }} />
                      </details>
                    ))}
                  </div>
                </Card>
              ))}
          </div>
          <div className="lg:col-span-2">
            <Card className="lg:sticky lg:top-6">
              <CardHeader title="Ämnets syfte" />
              <div className="prose-sv max-h-[70vh] overflow-y-auto p-5 text-sm text-slate-700 dark:text-slate-300" dangerouslySetInnerHTML={{ __html: syllabus.purposeHtml }} />
              <div className="border-t border-slate-100 dark:border-slate-800 px-5 py-3 text-xs text-slate-500 dark:text-slate-400">
                <a href="https://www.skolverket.se/undervisning/grundskolan/kursplaner-och-amnen-i-grundskolan" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 hover:text-indigo-600 dark:hover:text-indigo-400">
                  Läs mer på skolverket.se <ExternalLink className="size-3" />
                </a>
              </div>
            </Card>
          </div>
        </div>
      )}
    </>
  );
}
