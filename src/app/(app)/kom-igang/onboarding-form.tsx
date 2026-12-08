"use client";

import { useActionState, useState } from "react";
import { Check } from "lucide-react";
import { completeOnboarding, type FormState } from "../actions";
import { GRADE_SPANS, GRADE_SPAN_LABELS, SKOLVERKET_SUBJECTS, type GradeSpan } from "@/lib/constants";
import { Alert, Button, Card, Field, Input, cn } from "@/components/ui";

export function OnboardingForm({
  defaultName,
  defaultSchool,
  defaultSpans,
  existing,
}: {
  defaultName: string;
  defaultSchool: string;
  defaultSpans: string[];
  existing: string[];
}) {
  const [state, action, pending] = useActionState<FormState, FormData>(completeOnboarding, undefined);
  const [spans, setSpans] = useState<GradeSpan[]>(defaultSpans as GradeSpan[]);
  const [picked, setPicked] = useState<Set<string>>(new Set(existing));

  const toggleSpan = (s: GradeSpan) =>
    setSpans((cur) => (cur.includes(s) ? cur.filter((x) => x !== s) : [...cur, s]));
  const toggleSubject = (key: string) =>
    setPicked((cur) => {
      const next = new Set(cur);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });

  return (
    <form action={action} className="space-y-6">
      <Card className="p-6">
        <h2 className="mb-4 font-semibold">1. Om dig</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Namn" htmlFor="full_name">
            <Input id="full_name" name="full_name" defaultValue={defaultName} />
          </Field>
          <Field label="Skola (valfritt)" htmlFor="school">
            <Input id="school" name="school" defaultValue={defaultSchool} placeholder="t.ex. Ekbackeskolan" />
          </Field>
        </div>
      </Card>

      <Card className="p-6">
        <h2 className="mb-1 font-semibold">2. Vilka stadier undervisar du på?</h2>
        <p className="mb-4 text-sm text-slate-500 dark:text-slate-400">Välj ett eller flera.</p>
        <div className="grid gap-3 sm:grid-cols-3">
          {GRADE_SPANS.map((s) => {
            const on = spans.includes(s);
            return (
              <label
                key={s}
                className={cn(
                  "relative cursor-pointer rounded-xl p-4 ring-1 transition",
                  on ? "bg-indigo-50 dark:bg-indigo-500/15 ring-2 ring-indigo-500" : "ring-slate-200 dark:ring-slate-800 hover:ring-slate-300 dark:hover:ring-slate-700",
                )}
              >
                <input type="checkbox" name="grade_spans" value={s} checked={on} onChange={() => toggleSpan(s)} className="sr-only" />
                <div className="text-lg font-semibold">{s.replace("-", "–")}</div>
                <div className="text-sm text-slate-500 dark:text-slate-400">{GRADE_SPAN_LABELS[s].split(" (")[0]}</div>
                {on && <Check className="absolute top-3 right-3 size-4 text-indigo-600 dark:text-indigo-400" />}
              </label>
            );
          })}
        </div>
      </Card>

      <Card className="p-6">
        <h2 className="mb-1 font-semibold">3. Vilka ämnen undervisar du i?</h2>
        <p className="mb-4 text-sm text-slate-500 dark:text-slate-400">Ämnena kommer från Skolverkets kursplaner för grundskolan.</p>
        {spans.length === 0 && <p className="text-sm text-slate-500 dark:text-slate-400">Välj ett stadium ovan först.</p>}
        <div className="space-y-6">
          {GRADE_SPANS.filter((s) => spans.includes(s)).map((span) => (
            <div key={span}>
              <div className="mb-2 text-sm font-medium text-slate-700 dark:text-slate-300">{GRADE_SPAN_LABELS[span]}</div>
              <div className="flex flex-wrap gap-2">
                {SKOLVERKET_SUBJECTS.map((subj) => {
                  const key = `${subj.code}|${span}`;
                  const on = picked.has(key);
                  return (
                    <label
                      key={key}
                      className={cn(
                        "inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1.5 text-sm ring-1 transition select-none",
                        on ? "bg-indigo-600 text-white ring-indigo-600" : "bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 ring-slate-200 dark:ring-slate-800 hover:ring-slate-300 dark:hover:ring-slate-700",
                      )}
                    >
                      <input type="checkbox" name="subjects" value={key} checked={on} onChange={() => toggleSubject(key)} className="sr-only" />
                      {on && <Check className="size-3.5" />}
                      {subj.name}
                    </label>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </Card>

      {state?.error && <Alert>{state.error}</Alert>}
      <div className="flex justify-end">
        <Button type="submit" size="lg" disabled={pending}>
          {pending ? "Sparar…" : "Klart – till översikten"}
        </Button>
      </div>
    </form>
  );
}
