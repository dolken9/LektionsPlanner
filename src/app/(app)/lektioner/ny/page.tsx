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
  // Förifyllt från ett pass i lärarens schema.
  const startTime = typeof sp.tid === "string" && /^\d{2}:\d{2}$/.test(sp.tid) ? sp.tid : undefined;
  const rawLength = typeof sp.langd === "string" ? Math.round(Number(sp.langd) / 5) * 5 : NaN;
  const duration = rawLength >= 5 && rawLength <= 600 ? rawLength : undefined;
  const title = typeof sp.titel === "string" ? sp.titel.slice(0, 200) : undefined;
  const classIds = typeof sp.klass === "string" && classes.some((c) => c.id === sp.klass) ? [sp.klass] : undefined;
  const subjectId = typeof sp.amne === "string" && subjects.some((s) => s.id === sp.amne) ? sp.amne : undefined;
  return (
    <>
      <PageHeader
        breadcrumb={<Link href="/lektioner" className="hover:text-slate-700 dark:hover:text-slate-300">← Lektioner</Link>}
        title="Ny lektion"
      />
      <LessonForm subjects={subjects} classes={classes} areas={areas} defaults={{ date, areaId, startTime, duration, title, subjectId, classIds }} />
    </>
  );
}
