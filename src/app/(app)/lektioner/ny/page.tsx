import Link from "next/link";
import { getAreas, getScheduleClassNames, getSubjects } from "@/lib/data";
import { requireUser } from "@/lib/supabase/server";
import { todayISO } from "@/lib/dates";
import { PageHeader } from "@/components/ui";
import { LessonForm } from "@/components/forms/lesson-form";

export const metadata = { title: "Ny lektion" };

export default async function NewLessonPage({ searchParams }: PageProps<"/lektioner/ny">) {
  const sp = await searchParams;
  const [subjects, areas, classes, { user }] = await Promise.all([getSubjects(), getAreas(), getScheduleClassNames(), requireUser()]);
  const date = typeof sp.datum === "string" ? sp.datum : todayISO();
  const areaId = typeof sp.omrade === "string" ? sp.omrade : undefined;
  // Förifyllt från ett pass i lärarens schema.
  const startTime = typeof sp.tid === "string" && /^\d{2}:\d{2}$/.test(sp.tid) ? sp.tid : undefined;
  const rawLength = typeof sp.langd === "string" ? Math.round(Number(sp.langd) / 5) * 5 : NaN;
  const duration = rawLength >= 5 && rawLength <= 600 ? rawLength : undefined;
  const title = typeof sp.titel === "string" ? sp.titel.slice(0, 200) : undefined;
  // Klassen från passet i schemat, t.ex. "7A".
  const classNames = typeof sp.klass === "string" && sp.klass.trim() ? [sp.klass.trim().slice(0, 40)] : undefined;
  const subjectId = typeof sp.amne === "string" && subjects.some((s) => s.id === sp.amne) ? sp.amne : undefined;
  return (
    <>
      <PageHeader
        breadcrumb={<Link href="/lektioner" className="hover:text-slate-700 dark:hover:text-slate-300">← Lektioner</Link>}
        title="Ny lektion"
      />
      <LessonForm subjects={subjects} classes={classes} areas={areas} userId={user.id} defaults={{ date, areaId, startTime, duration, title, subjectId, classNames }} />
    </>
  );
}
