import Link from "next/link";
import { PlanningShare } from "@/components/social/planning-share";
import { notFound } from "next/navigation";
import { BookOpenCheck, Layers, Pencil, Plus, Printer } from "lucide-react";
import { getArea, getAttachments, getBlocks, getLessonOptions, getLessons } from "@/lib/data";
import { requireUser } from "@/lib/supabase/server";
import { Attachments } from "@/components/attachments";
import { deleteArea, linkLessonsToArea, setAreaBlock } from "../../actions";
import { AREA_STATUS, LESSON_STATUS, color } from "@/lib/constants";
import { formatRange, formatTime, formatWeekday, isoWeek, todayISO } from "@/lib/dates";
import { Badge, ButtonLink, Card, CardHeader, EmptyState, PageHeader, cn } from "@/components/ui";
import { ClassTags, GradeTag, Prose, SubjectTag } from "@/components/bits";
import { DeleteButton } from "@/components/action-buttons";
import { LinkedSyllabus } from "@/components/linked-syllabus";
import { AddExisting, ParentLink, UnlinkButton, type LinkCandidate } from "@/components/link-existing";

export default async function AreaPage({ params }: PageProps<"/omraden/[id]">) {
  const { id } = await params;
  const [area, lessons, blocks, lessonOptions, files, { user }] = await Promise.all([
    getArea(id),
    getLessons({ areaId: id }),
    getBlocks(),
    getLessonOptions(),
    getAttachments({ kind: "area", id }),
    requireUser(),
  ]);
  if (!area) notFound();
  // Lektioner som ligger inom områdets datum visas först, sedan efter datum.
  const inRange = (d: string) => d >= area.start_date && d <= area.end_date;
  const candidates: LinkCandidate[] = lessonOptions
    .filter((l) => l.area_plan_id !== area.id)
    .sort((a, b) => Number(inRange(b.lesson_date)) - Number(inRange(a.lesson_date)) || a.lesson_date.localeCompare(b.lesson_date))
    .map((l) => ({
      id: l.id,
      title: l.title,
      meta: `${formatWeekday(l.lesson_date)}${inRange(l.lesson_date) ? "" : " · utanför områdets datum"}`,
      subjectId: l.subject_id,
      subject: l.subject,
      linkedTo: l.area?.title ?? null,
    }));
  const addExisting = (size?: "sm" | "md") => (
    <AddExisting
      noun="lektioner"
      parentLabel="områdesplaneringen"
      parentSubjectId={area.subject_id}
      candidates={candidates}
      action={linkLessonsToArea.bind(null, area.id)}
      size={size}
    />
  );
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
            <PlanningShare type="area" id={area.id} />
            <ButtonLink href={`/utskrift/omrade/${area.id}`} variant="secondary"><Printer className="size-4" /> Skriv ut</ButtonLink>
            <ButtonLink href={`/omraden/${area.id}/redigera`} variant="secondary"><Pencil className="size-4" /> Redigera</ButtonLink>
            {addExisting()}
            <ButtonLink href={`/lektioner/ny?omrade=${area.id}&datum=${nextDate}`}><Plus className="size-4" /> Ny lektion</ButtonLink>
          </>
        }
      />

      <ParentLink
        icon={<Layers className="size-4 text-accent-600 dark:text-accent-400" />}
        label="Del av blocket"
        noneLabel="Fristående – inte kopplad till något block"
        connectLabel="Koppla till block"
        current={area.block ? { id: area.block.id, title: area.block.title, href: `/block/${area.block.id}` } : null}
        options={blocks.map((b) => ({ id: b.id, title: b.title, subjectId: b.subject_id, meta: formatRange(b.start_date, b.end_date) }))}
        itemSubjectId={area.subject_id}
        action={setAreaBlock.bind(null, area.id)}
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
                  description="Planera områdets lektioner eller lägg till lektioner du redan har gjort."
                  action={
                    <div className="flex flex-wrap justify-center gap-2">
                      {addExisting("sm")}
                      <ButtonLink href={`/lektioner/ny?omrade=${area.id}&datum=${nextDate}`} size="sm"><Plus className="size-4" /> Planera lektion</ButtonLink>
                    </div>
                  }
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
                            <li key={l.id} className="flex items-center gap-1">
                              <Link
                                href={`/lektioner/${l.id}`}
                                className={cn(
                                  "flex min-w-0 flex-1 items-center gap-3 rounded-xl px-3 py-2.5 ring-1 ring-slate-200 dark:ring-slate-800 transition hover:ring-accent-300 dark:hover:ring-accent-500/50",
                                  l.lesson_date === today && "bg-accent-50/60 dark:bg-accent-500/10",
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
                              <UnlinkButton action={linkLessonsToArea.bind(null, null, [l.id])} title="Koppla loss från områdesplaneringen" />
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
            <CardHeader title="Filer" description="Syns också i områdets lektioner." />
            <div className="p-5">
              <Attachments parent={{ kind: "area", id: area.id }} userId={user.id} files={files} emptyText="Inga filer ännu. Lägg till t.ex. presentationer, arbetsblad eller bedömningsmatriser." />
            </div>
          </Card>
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
