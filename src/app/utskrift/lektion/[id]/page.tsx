import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getAttachments, getLesson } from "@/lib/data";
import { formatTime, formatWeekday, isoWeek } from "@/lib/dates";
import { LESSON_STATUS } from "@/lib/constants";
import { classesLabel, subjectLabel } from "@/lib/print-helpers";
import { PrintShell } from "@/components/print";
import { PrintFields, PrintFiles, PrintFooter, PrintHeader, PrintSection, PrintSyllabus, PrintText } from "@/components/print-parts";

export const metadata: Metadata = { title: "Skriv ut lektion" };

export default async function PrintLessonPage({ params }: PageProps<"/utskrift/lektion/[id]">) {
  const { id } = await params;
  const [lesson, files] = await Promise.all([getLesson(id), getAttachments({ kind: "lesson", id })]);
  if (!lesson) notFound();
  const year = lesson.lesson_date.slice(0, 4);
  const time = lesson.start_time ? `${formatTime(lesson.start_time)}${lesson.duration_minutes ? ` (${lesson.duration_minutes} min)` : ""}` : null;

  return (
    <PrintShell
      title="Lektion"
      backHref={`/lektioner/${lesson.id}`}
      options={[
        { key: "kursplan", label: "Kursplanekoppling" },
        { key: "anteckningar", label: "Anteckningar", on: false },
        { key: "reflektion", label: "Reflektion", on: false },
        { key: "filer", label: "Fillista" },
        { key: "vikarie", label: "Rader för vikarien", on: false },
      ]}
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
      <PrintSection title="Lektionens mål"><PrintText text={lesson.goals} /></PrintSection>
      <PrintSection title="Genomförande"><PrintText text={lesson.content} /></PrintSection>
      <div className="mb-6">
        <PrintFields
          fields={[
            { title: "Material", text: lesson.materials },
            { title: "Läxa", text: lesson.homework },
            { title: "Anteckningar", text: lesson.notes, opt: "anteckningar" },
            { title: "Reflektion", text: lesson.reflection, opt: "reflektion" },
          ]}
        />
      </div>
      <PrintSyllabus content={lesson.central_content} criteria={lesson.grading_criteria} />
      <PrintFiles files={files} />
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
