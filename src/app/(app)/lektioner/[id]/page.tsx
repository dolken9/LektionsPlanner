import Link from "next/link";
import { notFound } from "next/navigation";
import { CalendarRange, CheckCircle2, Clock, Copy, Pencil, RotateCcw } from "lucide-react";
import { getLesson } from "@/lib/data";
import { deleteLesson, duplicateLesson, setLessonStatus } from "../../actions";
import { LESSON_STATUS } from "@/lib/constants";
import { formatTime, formatWeekday, isoWeek, startOfWeek } from "@/lib/dates";
import { Badge, ButtonLink, Card, CardHeader, PageHeader } from "@/components/ui";
import { ClassTags, Prose, SubjectTag } from "@/components/bits";
import { ActionButton, DeleteButton } from "@/components/action-buttons";
import { LinkedSyllabus } from "@/components/linked-syllabus";

export default async function LessonPage({ params }: PageProps<"/lektioner/[id]">) {
  const { id } = await params;
  const lesson = await getLesson(id);
  if (!lesson) notFound();
  const status = LESSON_STATUS[lesson.status as keyof typeof LESSON_STATUS];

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
            <ButtonLink href={`/lektioner/${lesson.id}/redigera`}><Pencil className="size-4" /> Redigera</ButtonLink>
          </>
        }
      />

      {lesson.area && (
        <Link
          href={`/omraden/${lesson.area.id}`}
          className="mb-6 flex items-center gap-3 rounded-xl bg-white dark:bg-slate-900 px-4 py-3 text-sm ring-1 ring-slate-200 dark:ring-slate-800 transition hover:ring-indigo-300 dark:hover:ring-indigo-500/50"
        >
          <CalendarRange className="size-4 text-indigo-600 dark:text-indigo-400" />
          <span className="text-slate-500 dark:text-slate-400">Del av områdesplaneringen</span>
          <span className="font-medium">{lesson.area.title}</span>
        </Link>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <CardHeader title="Lektionens mål" />
            <div className="p-5"><Prose text={lesson.goals} empty="Inga mål angivna." /></div>
          </Card>
          <Card>
            <CardHeader title="Genomförande" />
            <div className="p-5"><Prose text={lesson.content} empty="Inget genomförande planerat ännu." /></div>
          </Card>
          <Card>
            <CardHeader title="Koppling till kursplanen" description="Från Skolverket" />
            <div className="p-5"><LinkedSyllabus content={lesson.central_content} criteria={lesson.grading_criteria} /></div>
          </Card>
        </div>
        <div className="space-y-6">
          <Card>
            <CardHeader title="Material" />
            <div className="p-5"><Prose text={lesson.materials} /></div>
          </Card>
          <Card>
            <CardHeader title="Läxa" />
            <div className="p-5"><Prose text={lesson.homework} empty="Ingen läxa." /></div>
          </Card>
          <Card>
            <CardHeader title="Anteckningar" />
            <div className="p-5"><Prose text={lesson.notes} /></div>
          </Card>
          <Card>
            <CardHeader title="Reflektion" />
            <div className="p-5"><Prose text={lesson.reflection} empty="Skriv en reflektion efter lektionen via Redigera." /></div>
          </Card>
        </div>
      </div>

      <div className="mt-10 flex justify-end border-t border-slate-200 dark:border-slate-800 pt-6">
        <DeleteButton action={deleteLesson.bind(null, lesson.id)} label="Ta bort lektionen" />
      </div>
    </>
  );
}
