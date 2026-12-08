import Link from "next/link";
import { GraduationCap, LibraryBig, Plus, X } from "lucide-react";
import { getClasses, getSubjects } from "@/lib/data";
import { addClasses, deleteClass, deleteSubject, updateSubjectColor } from "../actions";
import { COLOR_KEYS, COLORS, GRADE_SPANS, GRADE_SPAN_LABELS } from "@/lib/constants";
import { Card, EmptyState, PageHeader, cn } from "@/components/ui";
import { DeleteButton } from "@/components/action-buttons";
import { AddSubjectForm } from "./add-subject-form";

export const metadata = { title: "Mina ämnen" };

export default async function SubjectsPage() {
  const [subjects, classes] = await Promise.all([getSubjects(), getClasses()]);
  return (
    <>
      <PageHeader title="Mina ämnen" description="Ämnena du undervisar i och vilka klasser du har i varje ämne. När du planerar en lektion visas bara klasserna i lektionens ämne." />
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
                      <div className="flex w-full flex-wrap items-center gap-2 pl-7">
                        <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Klasser:</span>
                        {classes
                          .filter((c) => c.subject_id === s.id)
                          .map((c) => (
                            <span key={c.id} className="inline-flex items-center gap-0.5 rounded-md bg-slate-100 dark:bg-slate-800 py-0.5 pl-2 pr-0.5 text-sm font-semibold text-slate-700 dark:text-slate-300">
                              {c.name}
                              <form action={deleteClass.bind(null, c.id)} className="contents">
                                <button title={`Ta bort ${c.name}`} className="rounded p-0.5 text-slate-400 dark:text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-700 hover:text-rose-600 dark:hover:text-rose-400">
                                  <X className="size-3.5" />
                                </button>
                              </form>
                            </span>
                          ))}
                        <form action={addClasses.bind(null, s.id)} className="flex items-center gap-1">
                          <input
                            name="names"
                            aria-label={`Lägg till klass i ${s.name}`}
                            placeholder="t.ex. 8C, 9A"
                            maxLength={200}
                            className="h-7 w-28 rounded-md border-0 bg-white dark:bg-slate-950/40 px-2 text-sm text-slate-900 dark:text-slate-100 ring-1 ring-inset ring-slate-300 dark:ring-slate-700 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:ring-2 focus:ring-indigo-500"
                          />
                          <button title="Lägg till klass" className="inline-flex size-7 items-center justify-center rounded-md text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-500/15">
                            <Plus className="size-4" />
                          </button>
                        </form>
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
