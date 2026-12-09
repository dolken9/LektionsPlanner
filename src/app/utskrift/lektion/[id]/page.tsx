import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getAttachments, getLesson } from "@/lib/data";
import { LONG_LINK_SECONDS, sectionOf, type LessonSection } from "@/lib/attachments";
import { LESSON_EXPORT_OPTIONS } from "@/lib/lesson-export-options";
import { formatTime, formatWeekday, isoWeek } from "@/lib/dates";
import { LESSON_STATUS } from "@/lib/constants";
import { classesLabel, subjectLabel } from "@/lib/print-helpers";
import { PrintShell } from "@/components/print";
import { PrintFields, PrintFileLinks, PrintFiles, PrintFooter, PrintHeader, PrintSection, PrintSyllabus, PrintText } from "@/components/print-parts";

export const metadata: Metadata = { title: "Skriv ut lektion" };

export default async function PrintLessonPage({ params }: PageProps<"/utskrift/lektion/[id]">) {
  const { id } = await params;
  // Länkarna till filerna gäller ett år, så att de går att klicka på i en sparad PDF långt efteråt.
  const [lesson, files] = await Promise.all([getLesson(id), getAttachments({ kind: "lesson", id }, LONG_LINK_SECONDS)]);
  if (!lesson) notFound();
  const areaFiles = lesson.area ? await getAttachments({ kind: "area", id: lesson.area.id }, LONG_LINK_SECONDS) : [];
  const filesIn = (s: LessonSection) => files.filter((f) => sectionOf(f) === s);
  const year = lesson.lesson_date.slice(0, 4);
  const time = lesson.start_time ? `${formatTime(lesson.start_time)}${lesson.duration_minutes ? ` (${lesson.duration_minutes} min)` : ""}` : null;

  return (
    <PrintShell
      title="Lektion"
      backHref={`/lektioner/${lesson.id}`}
      options={LESSON_EXPORT_OPTIONS.map((o) => ({ ...o }))}
      lessonExport={{ id: lesson.id, title: lesson.title, canEmail: !!process.env.RESEND_API_KEY }}
      presets={[
        { label: "Standard", keys: ["kursplan", "filer"] },
        { label: "För vikarie", keys: ["anteckningar", "filer", "vikarie"] },
        { label: "Allt", keys: ["kursplan", "anteckningar", "reflektion", "filer"] },
      ]}
    >
      <PrintHeader
        kicker={`Lektion · vecka ${isoWeek(lesson.lesson_date)}`}
        title={lesson.title}
        meta={[`${formatWeekday(lesson.lesson_date)} ${year}`, time, subjectLabel(lesson.subject), classesLabel(lesson.classes)]}
      />
      {lesson.area && (
        <p className="-mt-3 mb-6 text-sm text-slate-600">
          Del av områdesplaneringen <strong>{lesson.area.title}</strong>
          {lesson.status !== "planerad" && ` · ${LESSON_STATUS[lesson.status as keyof typeof LESSON_STATUS]?.label}`}
        </p>
      )}
      <PrintSection title="Lektionens mål"><PrintText text={lesson.goals} /><PrintFileLinks files={filesIn("goals")} /></PrintSection>
      <PrintSection title="Genomförande"><PrintText text={lesson.content} /><PrintFileLinks files={filesIn("content")} /></PrintSection>
      <div className="mb-6">
        <PrintFields
          fields={[
            { title: "Material", text: lesson.materials, files: filesIn("materials") },
            { title: "Läxa", text: lesson.homework, files: filesIn("homework") },
            { title: "Anteckningar", text: lesson.notes, opt: "anteckningar", files: filesIn("notes") },
            { title: "Reflektion", text: lesson.reflection, opt: "reflektion" },
          ]}
        />
      </div>
      <PrintSyllabus content={lesson.central_content} criteria={lesson.grading_criteria} />
      <PrintFiles files={areaFiles} title="Filer från områdesplaneringen" />
      <PrintSection title="Till vikarien" opt="vikarie">
        <p className="mb-1 text-sm text-slate-600">Hur gick lektionen? Skriv gärna om närvaro, vad klassen hann med och annat läraren behöver veta.</p>
        <div aria-hidden className="space-y-0">
          {Array.from({ length: 7 }, (_, i) => (
            <div key={i} className="h-8 border-b border-slate-300" />
          ))}
        </div>
      </PrintSection>
      <PrintFooter />
    </PrintShell>
  );
}
