import Link from "next/link";
import { PlanningShare } from "@/components/social/planning-share";
import { notFound } from "next/navigation";
import { CalendarRange, CheckCircle2, Clock, Copy, Pencil, Printer, RotateCcw } from "lucide-react";
import { getAreas, getAttachments, getLesson } from "@/lib/data";
import { requireUser } from "@/lib/supabase/server";
import { Attachments } from "@/components/attachments";
import { DownloadMenu, EmailButton } from "@/components/lesson-export";
import { sectionOf, type FileSection } from "@/lib/attachments";
import { deleteLesson, duplicateLesson, setLessonArea, setLessonStatus } from "../../actions";
import { LESSON_STATUS } from "@/lib/constants";
import { formatRange, formatTime, formatWeekday, isoWeek, startOfWeek } from "@/lib/dates";
import { Badge, ButtonLink, Card, CardHeader, PageHeader } from "@/components/ui";
import { ClassTags, Prose, SubjectTag } from "@/components/bits";
import { ActionButton, DeleteButton } from "@/components/action-buttons";
import { LinkedSyllabus } from "@/components/linked-syllabus";
import { ParentLink } from "@/components/link-existing";

export default async function LessonPage({ params }: PageProps<"/lektioner/[id]">) {
  const { id } = await params;
  const [lesson, areas, files, { user }] = await Promise.all([getLesson(id), getAreas(), getAttachments({ kind: "lesson", id }), requireUser()]);
  if (!lesson) notFound();
  const areaFiles = lesson.area ? await getAttachments({ kind: "area", id: lesson.area.id }) : [];
  const status = LESSON_STATUS[lesson.status as keyof typeof LESSON_STATUS];
  const filesIn = (s: FileSection) => files.filter((f) => sectionOf(f) === s);
  /** Filerna i en ruta, med uppladdning direkt i rutan. */
  const boxFiles = (s: FileSection) => (
    <Attachments parent={{ kind: "lesson", id: lesson.id }} section={s} userId={user.id} files={filesIn(s)} compact />
  );

  return (
    <>
      <PageHeader
        breadcrumb={
          <Link href={`/lektioner?vecka=${startOfWeek(lesson.lesson_date)}`} className="hover:text-slate-700 dark:hover:text-slate-300">
            ← Vecka {isoWeek(lesson.lesson_date)}
          </Link>
        }
        title={lesson.title}
        description={
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <span>{formatWeekday(lesson.lesson_date)}</span>
            {lesson.start_time && (
              <span className="inline-flex items-center gap-1">
                <Clock className="size-3.5" /> {formatTime(lesson.start_time)}
                {lesson.duration_minutes ? ` · ${lesson.duration_minutes} min` : ""}
              </span>
            )}
            <SubjectTag subject={lesson.subject} />
            <ClassTags classes={lesson.classes} />
            <Badge className={status?.cls}>{status?.label}</Badge>
          </div>
        }
        actions={
          <>
            <PlanningShare type="lesson" id={lesson.id} />
            {lesson.status === "planerad" ? (
              <ActionButton action={setLessonStatus.bind(null, lesson.id, "genomford")}>
                <CheckCircle2 className="size-4" /> Markera genomförd
              </ActionButton>
            ) : (
              <ActionButton action={setLessonStatus.bind(null, lesson.id, "planerad")}>
                <RotateCcw className="size-4" /> Återställ
              </ActionButton>
            )}
            <ActionButton action={duplicateLesson.bind(null, lesson.id)}>
              <Copy className="size-4" /> Duplicera
            </ActionButton>
            <ButtonLink href={`/utskrift/lektion/${lesson.id}`} variant="secondary"><Printer className="size-4" /> Skriv ut</ButtonLink>
            <DownloadMenu lessonId={lesson.id} />
            <EmailButton lessonId={lesson.id} title={lesson.title} canSend={!!process.env.RESEND_API_KEY} />
            {/* Redigera står för sig längst till höger, skilt från knapparna för utskrift och delning. */}
            <span aria-hidden className="mx-1 hidden w-px self-stretch bg-slate-200 sm:block dark:bg-slate-700" />
            <ButtonLink href={`/lektioner/${lesson.id}/redigera`}><Pencil className="size-4" /> Redigera</ButtonLink>
          </>
        }
      />

      <ParentLink
        icon={<CalendarRange className="size-4 text-accent-600 dark:text-accent-400" />}
        label="Del av områdesplaneringen"
        noneLabel="Inte kopplad till någon områdesplanering"
        connectLabel="Koppla till områdesplanering"
        current={lesson.area ? { id: lesson.area.id, title: lesson.area.title, href: `/omraden/${lesson.area.id}` } : null}
        options={areas
          // Områden som pågår när lektionen hålls visas först.
          .map((a) => ({ a, covers: lesson.lesson_date >= a.start_date && lesson.lesson_date <= a.end_date }))
          .sort((x, y) => Number(y.covers) - Number(x.covers))
          .map(({ a }) => ({ id: a.id, title: a.title, subjectId: a.subject_id, meta: formatRange(a.start_date, a.end_date) }))}
        itemSubjectId={lesson.subject_id}
        action={setLessonArea.bind(null, lesson.id)}
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <CardHeader title="Lektionens mål" />
            <div className="space-y-3 p-5"><Prose text={lesson.goals} empty="Inga mål angivna." /></div>
          </Card>
          <Card>
            <CardHeader title="Genomförande" />
            <div className="space-y-3 p-5"><Prose text={lesson.content} empty="Inget genomförande planerat ännu." /></div>
          </Card>
          <Card>
            <CardHeader title="Koppling till kursplanen" description="Från Skolverket" />
            <div className="p-5"><LinkedSyllabus content={lesson.central_content} criteria={lesson.grading_criteria} /></div>
          </Card>
          {/* Anteckningar och reflektion bredvid varandra under kursplanen, så att man slipper scrolla. */}
          <div className="grid gap-6 sm:grid-cols-2">
            <Card>
            <CardHeader title="Anteckningar" />
            <div className="space-y-3 p-5"><Prose text={lesson.notes} /></div>
            </Card>
            <Card>
            <CardHeader title="Reflektion" />
            <div className="p-5"><Prose text={lesson.reflection} empty="Skriv en reflektion efter lektionen via Redigera." /></div>
            </Card>
          </div>
        </div>
        <div className="space-y-6">
          <Card>
            <CardHeader title="Material" description="Text, länkar och filer. Klicka på en fil för att visa den, även i helskärm för klassen." />
            <div className="space-y-5 p-5">
              <Prose text={lesson.materials} empty="Inget material beskrivet." />
              <Attachments parent={{ kind: "lesson", id: lesson.id }} section="materials" userId={user.id} files={filesIn("materials")} emptyText="Inga filer i materialet ännu." />
              {areaFiles.length > 0 && lesson.area && (
                <div>
                  <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400 dark:text-slate-500">
                    Från områdesplaneringen
                  </div>
                  <Attachments files={areaFiles} readOnly />
                </div>
              )}
            </div>
          </Card>
          <Card>
            <CardHeader title="Läxa" />
            <div className="space-y-3 p-5"><Prose text={lesson.homework} empty="Ingen läxa." />{boxFiles("homework")}</div>
          </Card>
        </div>
      </div>

      <div className="mt-10 flex justify-end border-t border-slate-200 dark:border-slate-800 pt-6">
        <DeleteButton action={deleteLesson.bind(null, lesson.id)} label="Ta bort lektionen" />
      </div>
    </>
  );
}
