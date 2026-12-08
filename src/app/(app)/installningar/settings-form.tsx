"use client";

import { useActionState } from "react";
import { saveProfile, type FormState } from "../actions";
import { GRADE_SPANS, GRADE_SPAN_LABELS } from "@/lib/constants";
import { Alert, Button, Field, Input } from "@/components/ui";

export function SettingsForm({ fullName, school, spans }: { fullName: string; school: string; spans: string[] }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveProfile, undefined);
  return (
    <form action={action} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Namn" htmlFor="full_name">
          <Input id="full_name" name="full_name" defaultValue={fullName} />
        </Field>
        <Field label="Skola" htmlFor="school">
          <Input id="school" name="school" defaultValue={school} />
        </Field>
      </div>
      <fieldset>
        <legend className="mb-1.5 text-sm font-medium text-slate-700 dark:text-slate-300">Stadier</legend>
        <div className="flex flex-wrap gap-4">
          {GRADE_SPANS.map((s) => (
            <label key={s} className="flex items-center gap-2 text-sm">
              <input type="checkbox" name="grade_spans" value={s} defaultChecked={spans.includes(s)} className="size-4 rounded border-slate-300 dark:border-slate-700 text-indigo-600 dark:text-indigo-400" />
              {GRADE_SPAN_LABELS[s]}
            </label>
          ))}
        </div>
      </fieldset>
      {state?.error && <Alert>{state.error}</Alert>}
      {state?.ok && <Alert tone="success">Sparat!</Alert>}
      <Button type="submit" disabled={pending}>{pending ? "Sparar…" : "Spara"}</Button>
    </form>
  );
}
