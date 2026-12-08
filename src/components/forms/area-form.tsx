"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { saveArea, type FormState } from "@/app/(app)/actions";
import type { AreaPlan, Block, ClassRef, SchoolClass, Subject } from "@/lib/data";
import { AREA_STATUS, type CentralContentRef, type CriteriaRef, type GradeSpan } from "@/lib/constants";
import { formatRange } from "@/lib/dates";
import { Alert, Button, Card, Field, Input, Select, Textarea, buttonClass } from "@/components/ui";
import { SyllabusPicker } from "@/components/syllabus-picker";
import { ClassPicker, FormSection, GradeSelect, SubjectSelect } from "./shared";

export function AreaForm({
  area,
  subjects,
  classes,
  blocks,
  defaults,
}: {
  area?: AreaPlan & { classes?: ClassRef[] };
  subjects: Subject[];
  classes: SchoolClass[];
  blocks: Pick<Block, "id" | "title" | "start_date" | "end_date" | "subject_id">[];
  defaults?: { blockId?: string; subjectId?: string; start?: string; end?: string };
}) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveArea, undefined);
  const [subjectId, setSubjectId] = useState(area?.subject_id ?? defaults?.subjectId ?? "");
  const [classIds, setClassIds] = useState<string[]>((area?.classes ?? []).map((c) => c.id));
  const subject = subjects.find((s) => s.id === subjectId);
  const changeSubject = (id: string) => {
    setSubjectId(id);
    setClassIds((cur) => cur.filter((cid) => classes.some((c) => c.id === cid && c.subject_id === id)));
  };
  const span = (subject?.grade_span as GradeSpan) ?? null;
  const sameSubject = subjectId === (area?.subject_id ?? "");

  return (
    <form action={action}>
      {area && <input type="hidden" name="id" value={area.id} />}
      <Card className="px-6 py-8 sm:px-8">
        <FormSection title="Arbetsområde" description="Vad ska eleverna arbeta med under perioden?">
          <Field label="Namn" htmlFor="title">
            <Input id="title" name="title" required defaultValue={area?.title} placeholder="t.ex. Ekologi och ekosystem" autoFocus={!area} />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Ämne" htmlFor="subject_id">
              <SubjectSelect subjects={subjects} value={subjectId} onChange={changeSubject} />
            </Field>
            <Field label="Årskurs" htmlFor="grade">
              <GradeSelect span={span} defaultValue={area?.grade} />
            </Field>
          </div>
          <Field label="Klasser" hint="Vilka klasser områdesplaneringen gäller. Du kan välja flera.">
            <ClassPicker classes={classes} subjectId={subjectId} selected={classIds} onChange={setClassIds} />
          </Field>
          <Field label="Del av block" htmlFor="block_id" hint="Valfritt – en områdesplanering kan också vara fristående.">
            <Select id="block_id" name="block_id" defaultValue={area?.block_id ?? defaults?.blockId ?? ""}>
              <option value="">Fristående (inget block)</option>
              {blocks.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.title} ({formatRange(b.start_date, b.end_date)})
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Beskrivning" htmlFor="description">
            <Textarea id="description" name="description" defaultValue={area?.description ?? ""} placeholder="Kort beskrivning som eleverna också kan förstå." />
          </Field>
        </FormSection>

        <FormSection title="Tid och status">
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Startdatum" htmlFor="start_date">
              <Input id="start_date" name="start_date" type="date" required defaultValue={area?.start_date ?? defaults?.start} />
            </Field>
            <Field label="Slutdatum" htmlFor="end_date">
              <Input id="end_date" name="end_date" type="date" required defaultValue={area?.end_date ?? defaults?.end} />
            </Field>
            <Field label="Status" htmlFor="status">
              <Select id="status" name="status" defaultValue={area?.status ?? "planerad"}>
                {Object.entries(AREA_STATUS).map(([k, v]) => (
                  <option key={k} value={k}>{v.label}</option>
                ))}
              </Select>
            </Field>
          </div>
        </FormSection>

        <FormSection title="Mål och bedömning" description="Koppla till kursplanen och beskriv hur du bedömer.">
          <Field label="Mål för området" htmlFor="goals">
            <Textarea id="goals" name="goals" defaultValue={area?.goals ?? ""} placeholder="Efter området ska eleverna kunna…" />
          </Field>
          <Field label="Bedömning" htmlFor="assessment">
            <Textarea id="assessment" name="assessment" defaultValue={area?.assessment ?? ""} placeholder="t.ex. skriftligt prov v. 47, laborationsrapport, muntlig redovisning" />
          </Field>
          <SyllabusPicker
            key={subject?.skolverket_code ?? "none"}
            code={subject?.skolverket_code}
            span={span}
            initialContent={sameSubject ? ((area?.central_content as CentralContentRef[]) ?? []) : []}
            initialCriteria={sameSubject ? ((area?.grading_criteria as CriteriaRef[]) ?? []) : []}
          />
        </FormSection>
      </Card>
      {state?.error && <div className="mt-4"><Alert>{state.error}</Alert></div>}
      <div className="mt-6 flex justify-end gap-2">
        <Link href={area ? `/omraden/${area.id}` : "/omraden"} className={buttonClass({ variant: "secondary" })}>Avbryt</Link>
        <Button type="submit" disabled={pending}>{pending ? "Sparar…" : area ? "Spara ändringar" : "Skapa områdesplanering"}</Button>
      </div>
    </form>
  );
}
