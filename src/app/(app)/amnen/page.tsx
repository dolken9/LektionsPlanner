import Link from "next/link";
import { GraduationCap, LibraryBig } from "lucide-react";
import { getSubjects } from "@/lib/data";
import { deleteSubject, updateSubjectColor } from "../actions";
import { COLOR_KEYS, COLORS, GRADE_SPANS, GRADE_SPAN_LABELS } from "@/lib/constants";
import { Card, EmptyState, PageHeader, cn } from "@/components/ui";
import { DeleteButton } from "@/components/action-buttons";
import { AddSubjectForm } from "./add-subject-form";

export const metadata = { title: "Mina ämnen" };

export default async function SubjectsPage() {
  const subjects = await getSubjects();
  return (
    <>
      <PageHeader title="Mina ämnen" description="Ämnena du undervisar i. De används för att koppla planeringar till rätt kursplan." />
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          {subjects.length === 0 && (
            <EmptyState icon={<GraduationCap className="size-5" />} title="Inga ämnen än" description="Lägg till de ämnen du undervisar i." />
          )}
          {GRADE_SPANS.map((span) => {
            const list = subjects.filter((s) => s.grade_span === span);
            if (!list.length) return null;
            return (
              <Card key={span}>
                <div className="border-b border-slate-100 dark:border-slate-800 px-5 py-3 text-sm font-semibold">{GRADE_SPAN_LABELS[span]}</div>
                <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                  {list.map((s) => (
                    <li key={s.id} className="flex flex-wrap items-center gap-4 px-5 py-3">
                      <span className={cn("size-3 rounded-full", COLORS[s.color as keyof typeof COLORS]?.dot ?? "bg-slate-400 dark:bg-slate-500")} />
                      <span className="min-w-32 font-medium">{s.name}</span>
                      <div className="flex gap-1.5">
                        {COLOR_KEYS.map((k) => (
                          <form key={k} action={updateSubjectColor.bind(null, s.id, k)}>
                            <button
                              title={COLORS[k].label}
                              className={cn("block size-5 rounded-full ring-offset-1 dark:ring-offset-slate-900 transition hover:scale-110", COLORS[k].dot, s.color === k && "ring-2 ring-slate-900 dark:ring-slate-100")}
                            />
                          </form>
                        ))}
                      </div>
                      <div className="ml-auto flex items-center gap-1">
                        {s.skolverket_code && (
                          <Link
                            href={`/kursplaner/${s.skolverket_code}?stadium=${s.grade_span}`}
                            className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-sm text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-800 dark:hover:text-slate-200"
                          >
                            <LibraryBig className="size-4" /> Kursplan
                          </Link>
                        )}
                        <DeleteButton action={deleteSubject.bind(null, s.id)} label="" />
                      </div>
                    </li>
                  ))}
                </ul>
              </Card>
            );
          })}
        </div>
        <Card className="h-fit p-5">
          <h2 className="mb-4 font-semibold">Lägg till ämne</h2>
          <AddSubjectForm />
        </Card>
      </div>
    </>
  );
}
