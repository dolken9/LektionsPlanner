import Link from "next/link";
import { getAreas, getClasses, getSubjects } from "@/lib/data";
import { todayISO } from "@/lib/dates";
import { PageHeader } from "@/components/ui";
import { LessonForm } from "@/components/forms/lesson-form";

export const metadata = { title: "Ny lektion" };

export default async function NewLessonPage({ searchParams }: PageProps<"/lektioner/ny">) {
  const sp = await searchParams;
  const [subjects, areas, classes] = await Promise.all([getSubjects(), getAreas(), getClasses()]);
  const date = typeof sp.datum === "string" ? sp.datum : todayISO();
  const areaId = typeof sp.omrade === "string" ? sp.omrade : undefined;
  return (
    <>
      <PageHeader
        breadcrumb={<Link href="/lektioner" className="hover:text-slate-700 dark:hover:text-slate-300">← Lektioner</Link>}
        title="Ny lektion"
      />
      <LessonForm subjects={subjects} classes={classes} areas={areas} defaults={{ date, areaId }} />
    </>
  );
}
