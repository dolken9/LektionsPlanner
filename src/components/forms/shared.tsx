"use client";

import Link from "next/link";
import type { SchoolClass, Subject } from "@/lib/data";
import { GRADES_BY_SPAN, GRADE_SPAN_LABELS, GRADE_SPANS, gradeLabel, type GradeSpan, COLOR_KEYS, COLORS } from "@/lib/constants";
import { Select, cn } from "@/components/ui";

export function SubjectSelect({
  subjects,
  value,
  onChange,
  name = "subject_id",
  allowEmpty = true,
}: {
  subjects: Subject[];
  value: string;
  onChange: (v: string) => void;
  name?: string;
  allowEmpty?: boolean;
}) {
  return (
    <Select id={name} name={name} value={value} onChange={(e) => onChange(e.target.value)}>
      {allowEmpty && <option value="">Inget ämne</option>}
      {GRADE_SPANS.map((span) => {
        const list = subjects.filter((s) => s.grade_span === span);
        if (!list.length) return null;
        return (
          <optgroup key={span} label={GRADE_SPAN_LABELS[span]}>
            {list.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} {span.replace("-", "–")}
              </option>
            ))}
          </optgroup>
        );
      })}
    </Select>
  );
}

export function GradeSelect({ span, defaultValue }: { span: GradeSpan | null; defaultValue?: number | null }) {
  const grades = span ? GRADES_BY_SPAN[span] : [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
  return (
    <Select id="grade" name="grade" defaultValue={defaultValue ?? ""} key={span ?? "all"}>
      <option value="">Ingen specifik årskurs</option>
      {grades.map((g) => (
        <option key={g} value={g}>
          {gradeLabel(g)}
        </option>
      ))}
    </Select>
  );
}

export function ColorPicker({ defaultValue = "indigo" }: { defaultValue?: string }) {
  return (
    <div className="flex flex-wrap gap-2">
      {COLOR_KEYS.map((k) => (
        <label key={k} title={COLORS[k].label} className="cursor-pointer">
          <input type="radio" name="color" value={k} defaultChecked={k === defaultValue} className="peer sr-only" />
          <span
            className={cn(
              "block size-7 rounded-full ring-2 ring-transparent ring-offset-2 dark:ring-offset-slate-900 transition peer-checked:ring-slate-900 dark:peer-checked:ring-slate-100 peer-focus-visible:ring-indigo-500",
              COLORS[k].dot,
            )}
          />
        </label>
      ))}
    </div>
  );
}

export function FormSection({ title, description, children }: { title: string; description?: string; children: React.ReactNode }) {
  return (
    <section className="grid gap-6 border-b border-slate-100 dark:border-slate-800 py-8 first:pt-0 last:border-0 md:grid-cols-3">
      <div>
        <h2 className="font-semibold text-slate-900 dark:text-slate-100">{title}</h2>
        {description && <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{description}</p>}
      </div>
      <div className="space-y-5 md:col-span-2">{children}</div>
    </section>
  );
}

/** Kryssrutor för klasserna i det valda ämnet. Visar bara ämnets egna klasser. */
export function ClassPicker({
  classes,
  subjectId,
  selected,
  onChange,
}: {
  classes: Pick<SchoolClass, "id" | "name" | "subject_id">[];
  subjectId: string;
  selected: string[];
  onChange: (ids: string[]) => void;
}) {
  if (!subjectId) return <p className="text-sm text-slate-500 dark:text-slate-400">Välj ett ämne för att se dina klasser i det.</p>;
  const list = classes.filter((c) => c.subject_id === subjectId);
  if (!list.length) {
    return (
      <p className="text-sm text-slate-500 dark:text-slate-400">
        Du har inga klasser i det här ämnet än.{" "}
        <Link href="/amnen" className="font-medium text-indigo-600 dark:text-indigo-400 hover:underline">Lägg till klasser under Mina ämnen</Link>
      </p>
    );
  }
  const toggle = (id: string) => onChange(selected.includes(id) ? selected.filter((x) => x !== id) : [...selected, id]);
  return (
    <div className="flex flex-wrap gap-2">
      {list.map((c) => (
        <label key={c.id} className="cursor-pointer">
          <input type="checkbox" name="class_ids" value={c.id} checked={selected.includes(c.id)} onChange={() => toggle(c.id)} className="peer sr-only" />
          <span className="inline-flex h-9 min-w-12 items-center justify-center rounded-lg px-3 text-sm font-medium ring-1 ring-inset ring-slate-300 dark:ring-slate-700 text-slate-700 dark:text-slate-300 transition hover:bg-slate-50 dark:hover:bg-slate-800 peer-checked:bg-indigo-600 peer-checked:text-white peer-checked:ring-indigo-600 dark:peer-checked:bg-indigo-500 dark:peer-checked:ring-indigo-500 peer-focus-visible:ring-2 peer-focus-visible:ring-indigo-500">
            {c.name}
          </span>
        </label>
      ))}
    </div>
  );
}
