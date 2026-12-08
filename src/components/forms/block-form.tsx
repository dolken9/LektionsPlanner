"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { saveBlock, type FormState } from "@/app/(app)/actions";
import type { Block, Subject } from "@/lib/data";
import type { GradeSpan } from "@/lib/constants";
import { Alert, Button, Card, Field, Input, Textarea, buttonClass } from "@/components/ui";
import { ColorPicker, FormSection, GradeSelect, SubjectSelect } from "./shared";

export function BlockForm({ block, subjects, defaults }: { block?: Block; subjects: Subject[]; defaults?: { start: string; end: string } }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveBlock, undefined);
  const [subjectId, setSubjectId] = useState(block?.subject_id ?? "");
  const span = (subjects.find((s) => s.id === subjectId)?.grade_span as GradeSpan) ?? null;

  return (
    <form action={action}>
      {block && <input type="hidden" name="id" value={block.id} />}
      <Card className="px-6 py-8 sm:px-8">
        <FormSection title="Om blocket" description="Ett block samlar flera områdesplaneringar, t.ex. ett tema över en eller flera terminer.">
          <Field label="Namn" htmlFor="title">
            <Input id="title" name="title" required defaultValue={block?.title} placeholder="t.ex. Hållbar utveckling – åk 8" autoFocus={!block} />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Ämne (valfritt)" htmlFor="subject_id" hint="Lämna tomt för ämnesövergripande block.">
              <SubjectSelect subjects={subjects} value={subjectId} onChange={setSubjectId} />
            </Field>
            <Field label="Årskurs" htmlFor="grade">
              <GradeSelect span={span} defaultValue={block?.grade} />
            </Field>
          </div>
          <Field label="Beskrivning" htmlFor="description">
            <Textarea id="description" name="description" defaultValue={block?.description ?? ""} placeholder="Vad handlar blocket om? Övergripande syfte och idéer." />
          </Field>
        </FormSection>
        <FormSection title="Tid" description="Block kan sträcka sig över flera terminer.">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Startdatum" htmlFor="start_date">
              <Input id="start_date" name="start_date" type="date" required defaultValue={block?.start_date ?? defaults?.start} />
            </Field>
            <Field label="Slutdatum" htmlFor="end_date">
              <Input id="end_date" name="end_date" type="date" required defaultValue={block?.end_date ?? defaults?.end} />
            </Field>
          </div>
          <Field label="Färg i översikten">
            <ColorPicker defaultValue={block?.color} />
          </Field>
        </FormSection>
      </Card>
      {state?.error && <div className="mt-4"><Alert>{state.error}</Alert></div>}
      <div className="mt-6 flex justify-end gap-2">
        <Link href={block ? `/block/${block.id}` : "/block"} className={buttonClass({ variant: "secondary" })}>Avbryt</Link>
        <Button type="submit" disabled={pending}>{pending ? "Sparar…" : block ? "Spara ändringar" : "Skapa block"}</Button>
      </div>
    </form>
  );
}
