import Link from "next/link";
import { notFound } from "next/navigation";
import { BookOpenCheck, Layers, Pencil, Plus } from "lucide-react";
import { getArea, getLessons } from "@/lib/data";
import { deleteArea } from "../../actions";
import { AREA_STATUS, LESSON_STATUS, color } from "@/lib/constants";
import { formatRange, formatTime, formatWeekday, isoWeek, todayISO } from "@/lib/dates";
import { Badge, ButtonLink, Card, CardHeader, EmptyState, PageHeader, cn } from "@/components/ui";
import { ClassTags, GradeTag, Prose, SubjectTag } from "@/components/bits";
import { DeleteButton } from "@/components/action-buttons";
import { LinkedSyllabus } from "@/components/linked-syllabus";

export default async function AreaPage({ params }: PageProps<"/omraden/[id]">) {
  const { id } = await params;
  const [area, lessons] = await Promise.all([getArea(id), getLessons({ areaId: id })]);
  if (!area) notFound();
  const status = AREA_STATUS[area.status as keyof typeof AREA_STATUS];
  const today = todayISO();
  const nextDate = today >= area.start_date && today <= area.end_date ? today : area.start_date;

  // Gruppera lektioner per vecka
  const weeks = new Map<number, typeof lessons>();
  for (const l of lessons) {
    const w = isoWeek(l.lesson_date);
    weeks.set(w, [...(weeks.get(w) ?? []), l]);
  }
  const done = lessons.filter((l) => l.status === "genomford").length;

  return (
    <>
      <PageHeader
        breadcrumb={
          area.block ? (
            <Link href={`/block/${area.block.id}`} className="inline-flex items-center gap-1 hover:text-slate-700 dark:hover:text-slate-300">
              <Layers className="size-3.5" /> {area.block.title}
            </Link>
          ) : (
            <Link href="/omraden" className="hover:text-slate-700 dark:hover:text-slate-300">← Områdesplaneringar</Link>
          )
        }
        title={area.title}
        description={
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <span>{formatRange(area.start_date, area.end_date)}</span>
            <SubjectTag subject={area.subject} />
            <GradeTag grade={area.grade} />
            <ClassTags classes={area.classes} />
            <Badge className={status?.cls}>{status?.label}</Badge>
          </div>
        }
        actions={
          <>
            <ButtonLink href={`/omraden/${area.id}/redigera`} variant="secondary"><Pencil className="size-4" /> Redigera</ButtonLink>
            <ButtonLink href={`/lektioner/ny?omrade=${area.id}&datum=${nextDate}`}><Plus className="size-4" /> Ny lektion</ButtonLink>
          </>
        }
      />

      <div className="grid gap-6 lg:grid-cols-5">
        <div className="space-y-6 lg:col-span-3">
          <Card>
            <CardHeader
              title="Lektioner"
              description={lessons.length ? `${done} av ${lessons.length} genomförda` : undefined}
            />
            <div className="p-5">
              {lessons.length === 0 ? (
                <EmptyState
                  icon={<BookOpenCheck className="size-5" />}
                  title="Inga lektioner kopplade än"
                  description="Planera områdets lektioner – de hamnar automatiskt i veckovyn."
                  action={<ButtonLink href={`/lektioner/ny?omrade=${area.id}&datum=${nextDate}`} size="sm"><Plus className="size-4" /> Planera lektion</ButtonLink>}
                />
              ) : (
                <div className="space-y-5">
                  {[...weeks.entries()].map(([w, list]) => (
                    <div key={w}>
                      <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400 dark:text-slate-500">Vecka {w}</div>
                      <ol className="space-y-2">
                        {list.map((l) => {
                          const s = LESSON_STATUS[l.status as keyof typeof LESSON_STATUS];
                          return (
                            <li key={l.id}>
                              <Link
                                href={`/lektioner/${l.id}`}
                                className={cn(
                                  "flex items-center gap-3 rounded-xl px-3 py-2.5 ring-1 ring-slate-200 dark:ring-slate-800 transition hover:ring-indigo-300 dark:hover:ring-indigo-500/50",
                                  l.lesson_date === today && "bg-indigo-50/60 dark:bg-indigo-500/10",
                                )}
                              >
                                <span className={`h-8 w-1 shrink-0 rounded-full ${color(l.subject?.color ?? area.subject?.color).bar}`} />
                                <div className="min-w-0 flex-1">
                                  <div className="truncate text-sm font-medium">{l.title}</div>
                                  <div className="text-xs text-slate-500 dark:text-slate-400">
                                    {formatWeekday(l.lesson_date)}
                                    {l.start_time ? ` · ${formatTime(l.start_time)}` : ""}
                                  </div>
                                </div>
                                {l.status !== "planerad" && <Badge className={s?.cls}>{s?.label}</Badge>}
                              </Link>
                            </li>
                          );
                        })}
                      </ol>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </Card>
          <Card>
            <CardHeader title="Koppling till kursplanen" description="Från Skolverket" />
            <div className="p-5"><LinkedSyllabus content={area.central_content} criteria={area.grading_criteria} /></div>
          </Card>
        </div>
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <CardHeader title="Beskrivning" />
            <div className="p-5"><Prose text={area.description} /></div>
          </Card>
          <Card>
            <CardHeader title="Mål" />
            <div className="p-5"><Prose text={area.goals} /></div>
          </Card>
          <Card>
            <CardHeader title="Bedömning" />
            <div className="p-5"><Prose text={area.assessment} /></div>
          </Card>
        </div>
      </div>

      <div className="mt-10 flex items-center justify-between border-t border-slate-200 dark:border-slate-800 pt-6">
        <p className="text-xs text-slate-400 dark:text-slate-500">Lektionerna finns kvar om områdesplaneringen tas bort.</p>
        <DeleteButton action={deleteArea.bind(null, area.id)} label="Ta bort områdesplaneringen" />
      </div>
    </>
  );
}
