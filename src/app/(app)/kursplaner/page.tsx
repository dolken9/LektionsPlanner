import Link from "next/link";
import { LibraryBig } from "lucide-react";
import { getSubjects } from "@/lib/data";
import { SKOLVERKET_SUBJECTS } from "@/lib/constants";
import { Card, PageHeader } from "@/components/ui";
import { SubjectTag } from "@/components/bits";

export const metadata = { title: "Kursplaner" };

export default async function SyllabiPage() {
  const mine = (await getSubjects()).filter((s) => s.skolverket_code);
  return (
    <>
      <PageHeader title="Kursplaner" description="Grundskolans kursplaner, centralt innehåll och betygskriterier – direkt från Skolverket." />
      {mine.length > 0 && (
        <section className="mb-10">
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-400 dark:text-slate-500">Mina ämnen</h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {mine.map((s) => (
              <Link key={s.id} href={`/kursplaner/${s.skolverket_code}?stadium=${s.grade_span}`}>
                <Card className="p-4 transition hover:shadow-md hover:ring-1 hover:ring-indigo-300 dark:hover:ring-indigo-500/50">
                  <SubjectTag subject={s} />
                </Card>
              </Link>
            ))}
          </div>
        </section>
      )}
      <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-400 dark:text-slate-500">Alla ämnen i grundskolan</h2>
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {SKOLVERKET_SUBJECTS.map((s) => (
          <Link key={s.code} href={`/kursplaner/${s.code}`} className="flex items-center gap-3 rounded-xl bg-white dark:bg-slate-900 px-4 py-3 text-sm font-medium ring-1 ring-slate-200 dark:ring-slate-800 transition hover:ring-indigo-300 dark:hover:ring-indigo-500/50">
            <LibraryBig className="size-4 text-slate-400 dark:text-slate-500" />
            {s.name}
          </Link>
        ))}
      </div>
    </>
  );
}
