"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { saveLesson, type FormState } from "@/app/(app)/actions";
import type { AreaPlan, ClassRef, Lesson, SchoolClass, Subject } from "@/lib/data";
import { LESSON_STATUS, type CentralContentRef, type CriteriaRef, type GradeSpan } from "@/lib/constants";
import { Alert, Button, Card, Field, Input, Select, Textarea, buttonClass } from "@/components/ui";
import { SyllabusPicker } from "@/components/syllabus-picker";
import { ClassPicker, FormSection, SubjectSelect } from "./shared";

export function LessonForm({
  lesson,
  subjects,
  classes,
  areas,
  defaults,
}: {
  lesson?: Lesson & { classes?: ClassRef[] };
  subjects: Subject[];
  classes: SchoolClass[];
  areas: (Pick<AreaPlan, "id" | "title" | "subject_id" | "central_content"> & { classes?: ClassRef[] })[];
  defaults?: { areaId?: string; date?: string; subjectId?: string; startTime?: string; duration?: number; title?: string; classIds?: string[] };
}) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveLesson, undefined);
  const initialArea = lesson?.area_plan_id ?? defaults?.areaId ?? "";
  const [areaId, setAreaId] = useState(initialArea);
  const [subjectId, setSubjectId] = useState(
    lesson?.subject_id ?? defaults?.subjectId ?? areas.find((a) => a.id === initialArea)?.subject_id ?? "",
  );
  const [classIds, setClassIds] = useState<string[]>(
    lesson ? (lesson.classes ?? []).map((c) => c.id) : defaults?.classIds ?? (areas.find((a) => a.id === initialArea)?.classes ?? []).map((c) => c.id),
  );
  const subject = subjects.find((s) => s.id === subjectId);
  const span = (subject?.grade_span as GradeSpan) ?? null;
  const sameSubject = subjectId === (lesson?.subject_id ?? "");

  const onAreaChange = (id: string) => {
    setAreaId(id);
    const a = areas.find((x) => x.id === id);
    if (a?.subject_id) changeSubject(a.subject_id);
    if (a?.classes?.length) setClassIds(a.classes.map((c) => c.id));
  };

  /** Klasser hör till ett ämne, så byter man ämne behålls bara klasser som finns i det nya. */
  const changeSubject = (id: string) => {
    setSubjectId(id);
    setClassIds((cur) => cur.filter((cid) => classes.some((c) => c.id === cid && c.subject_id === id)));
  };

  const visibleAreas = subjectId ? areas.filter((a) => !a.subject_id || a.subject_id === subjectId || a.id === areaId) : areas;

  return (
    <form action={action}>
      {lesson && <input type="hidden" name="id" value={lesson.id} />}
      <Card className="px-6 py-8 sm:px-8">
        <FormSection title="Lektion" description="Grundinformation och koppling till områdesplanering.">
          <Field label="Rubrik" htmlFor="title">
            <Input id="title" name="title" required defaultValue={lesson?.title ?? defaults?.title} placeholder="t.ex. Introduktion till fotosyntes" autoFocus={!lesson} />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Områdesplanering" htmlFor="area_plan_id">
              <Select id="area_plan_id" name="area_plan_id" value={areaId} onChange={(e) => onAreaChange(e.target.value)}>
                <option value="">Ingen områdesplanering</option>
                {visibleAreas.map((a) => (
                  <option key={a.id} value={a.id}>{a.title}</option>
                ))}
              </Select>
            </Field>
            <Field label="Ämne" htmlFor="subject_id">
              <SubjectSelect subjects={subjects} value={subjectId} onChange={changeSubject} />
            </Field>
          </div>
          <Field label="Klasser" hint="Vilka klasser lektionen är för. Du kan välja flera.">
            <ClassPicker classes={classes} subjectId={subjectId} selected={classIds} onChange={setClassIds} />
          </Field>
          <div className="grid gap-4 sm:grid-cols-4">
            <Field label="Datum" htmlFor="lesson_date" className="sm:col-span-2">
              <Input id="lesson_date" name="lesson_date" type="date" required defaultValue={lesson?.lesson_date ?? defaults?.date} />
            </Field>
            <Field label="Starttid" htmlFor="start_time">
              <Input id="start_time" name="start_time" type="time" defaultValue={lesson?.start_time?.slice(0, 5) ?? defaults?.startTime ?? ""} />
            </Field>
            <Field label="Längd (min)" htmlFor="duration_minutes">
              <Input id="duration_minutes" name="duration_minutes" type="number" min={5} max={600} step={5} defaultValue={lesson?.duration_minutes ?? defaults?.duration ?? 60} />
            </Field>
          </div>
          {lesson && (
            <Field label="Status" htmlFor="status">
              <Select id="status" name="status" defaultValue={lesson.status}>
                {Object.entries(LESSON_STATUS).map(([k, v]) => (
                  <option key={k} value={k}>{v.label}</option>
                ))}
              </Select>
            </Field>
          )}
        </FormSection>

        <FormSection title="Planering" description="Vad ska eleverna lära sig och hur går lektionen till?">
          <Field label="Lektionens mål" htmlFor="goals">
            <Textarea id="goals" name="goals" defaultValue={lesson?.goals ?? ""} placeholder="Eleverna ska kunna…" className="min-h-20" />
          </Field>
          <Field label="Genomförande" htmlFor="content" hint="Tips: dela upp i start, arbete och avslut.">
            <Textarea
              id="content"
              name="content"
              defaultValue={lesson?.content ?? ""}
              className="min-h-40"
              placeholder={"Start (10 min): …\nArbete (35 min): …\nAvslut (10 min): …"}
            />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Material" htmlFor="materials">
              <Textarea id="materials" name="materials" defaultValue={lesson?.materials ?? ""} className="min-h-20" placeholder="Läromedel, länkar, utrustning…" />
            </Field>
            <Field label="Läxa" htmlFor="homework">
              <Textarea id="homework" name="homework" defaultValue={lesson?.homework ?? ""} className="min-h-20" />
            </Field>
          </div>
          <Field label="Anteckningar" htmlFor="notes" hint="Anpassningar, elever att tänka på, praktiska saker.">
            <Textarea id="notes" name="notes" defaultValue={lesson?.notes ?? ""} className="min-h-20" />
          </Field>
          {lesson && (
            <Field label="Reflektion efter lektionen" htmlFor="reflection">
              <Textarea id="reflection" name="reflection" defaultValue={lesson.reflection ?? ""} className="min-h-20" placeholder="Vad fungerade? Vad ändrar du till nästa gång?" />
            </Field>
          )}
        </FormSection>

        <FormSection title="Koppling till kursplanen" description="Hämtas direkt från Skolverket utifrån valt ämne och stadium.">
          <SyllabusPicker
            key={subject?.skolverket_code ?? "none"}
            code={subject?.skolverket_code}
            span={span}
            initialContent={sameSubject ? ((lesson?.central_content as CentralContentRef[]) ?? []) : []}
            initialCriteria={sameSubject ? ((lesson?.grading_criteria as CriteriaRef[]) ?? []) : []}
          />
        </FormSection>
      </Card>
      {state?.error && <div className="mt-4"><Alert>{state.error}</Alert></div>}
      <div className="mt-6 flex justify-end gap-2">
        <Link href={lesson ? `/lektioner/${lesson.id}` : "/lektioner"} className={buttonClass({ variant: "secondary" })}>Avbryt</Link>
        <Button type="submit" disabled={pending}>{pending ? "Sparar…" : lesson ? "Spara ändringar" : "Skapa lektion"}</Button>
      </div>
    </form>
  );
}
