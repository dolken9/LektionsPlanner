"use client";

import { useActionState } from "react";
import { Plus, Save } from "lucide-react";
import { addSharedLesson, saveSharedPlanning } from "../../../social-actions";
import type { FormState } from "../../../actions";
import { AREA_STATUS, LESSON_STATUS } from "@/lib/constants";
import type { PlanningType } from "@/lib/social-shared";
import { Alert, Button, Field, Input, Select, Textarea } from "@/components/ui";

type Item = Record<string, unknown>;
const v = (item: Item, k: string) => (item[k] == null ? "" : String(item[k]));

/** Formulär för att samplanera: textfälten i en delad planering. */
export function SharedEditForm({ type, item, readOnly }: { type: PlanningType; item: Item; readOnly: boolean }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveSharedPlanning.bind(null, type, String(item.id)), undefined);
  const text = (name: string, label: string, rows = 4) => (
    <Field label={label} htmlFor={name}>
      <Textarea id={name} name={name} defaultValue={v(item, name)} readOnly={readOnly} rows={rows} />
    </Field>
  );
  return (
    <form action={action} className="space-y-4">
      <fieldset disabled={readOnly} className="space-y-4">
        <Field label="Rubrik" htmlFor="title">
          <Input id="title" name="title" defaultValue={v(item, "title")} required maxLength={200} />
        </Field>
        {type === "lesson" ? (
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Datum" htmlFor="lesson_date"><Input id="lesson_date" name="lesson_date" type="date" defaultValue={v(item, "lesson_date")} required /></Field>
            <Field label="Starttid" htmlFor="start_time"><Input id="start_time" name="start_time" type="time" defaultValue={v(item, "start_time").slice(0, 5)} /></Field>
            <Field label="Längd (min)" htmlFor="duration_minutes"><Input id="duration_minutes" name="duration_minutes" type="number" min={1} max={600} defaultValue={v(item, "duration_minutes")} /></Field>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Startdatum" htmlFor="start_date"><Input id="start_date" name="start_date" type="date" defaultValue={v(item, "start_date")} required /></Field>
            <Field label="Slutdatum" htmlFor="end_date"><Input id="end_date" name="end_date" type="date" defaultValue={v(item, "end_date")} required /></Field>
          </div>
        )}
        {type !== "block" && (
          <Field label="Status" htmlFor="status">
            <Select id="status" name="status" defaultValue={v(item, "status")}>
              {Object.entries(type === "area" ? AREA_STATUS : LESSON_STATUS).map(([k, s]) => (
                <option key={k} value={k}>{s.label}</option>
              ))}
            </Select>
          </Field>
        )}
        {type === "block" && text("description", "Beskrivning", 6)}
        {type === "area" && (
          <>
            {text("description", "Beskrivning")}
            {text("goals", "Mål")}
            {text("assessment", "Bedömning")}
          </>
        )}
        {type === "lesson" && (
          <>
            {text("goals", "Mål")}
            {text("content", "Genomförande", 6)}
            {text("materials", "Material", 3)}
            {text("homework", "Läxa", 2)}
            {text("notes", "Anteckningar", 3)}
          </>
        )}
      </fieldset>
      {state?.error && <Alert>{state.error}</Alert>}
      {state?.ok && <Alert tone="success">Sparat. Alla i gruppen ser ändringen.</Alert>}
      {!readOnly && (
        <Button type="submit" disabled={pending}><Save className="size-4" /> {pending ? "Sparar…" : "Spara ändringar"}</Button>
      )}
    </form>
  );
}

export function AddSharedLessonForm({ areaId, defaultDate }: { areaId: string; defaultDate: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(addSharedLesson.bind(null, areaId), undefined);
  return (
    <form action={action} className="space-y-2">
      <div className="flex flex-col gap-2 sm:flex-row">
        <Input name="title" required maxLength={200} placeholder="Ny lektion, t.ex. Laboration: fotosyntes" aria-label="Lektionens rubrik" />
        <Input name="lesson_date" type="date" required defaultValue={defaultDate} aria-label="Datum" className="sm:w-44" />
        <Button type="submit" variant="secondary" disabled={pending}><Plus className="size-4" /> Lägg till</Button>
      </div>
      {state?.error && <Alert>{state.error}</Alert>}
    </form>
  );
}
