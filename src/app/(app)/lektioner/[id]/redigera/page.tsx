import Link from "next/link";
import { notFound } from "next/navigation";
import { getAreas, getLesson, getSubjects } from "@/lib/data";
import { PageHeader } from "@/components/ui";
import { LessonForm } from "@/components/forms/lesson-form";

export const metadata = { title: "Redigera lektion" };

export default async function EditLessonPage({ params }: PageProps<"/lektioner/[id]/redigera">) {
  const { id } = await params;
  const [lesson, subjects, areas] = await Promise.all([getLesson(id), getSubjects(), getAreas()]);
  if (!lesson) notFound();
  return (
    <>
      <PageHeader
        breadcrumb={<Link href={`/lektioner/${id}`} className="hover:text-slate-700 dark:hover:text-slate-300">← {lesson.title}</Link>}
        title="Redigera lektion"
      />
      <LessonForm lesson={lesson} subjects={subjects} areas={areas} />
    </>
  );
}
