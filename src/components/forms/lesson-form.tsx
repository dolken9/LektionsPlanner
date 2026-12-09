"use client";

import Link from "next/link";
import { BookOpenCheck, CalendarDays, House, NotebookPen, Pencil, Plus, X } from "lucide-react";
import { useActionState, useState, type ReactNode } from "react";
import { saveLesson, type FormState } from "@/app/(app)/actions";
import type { AreaPlan, ClassRef, Lesson, Subject } from "@/lib/data";
import { sectionOf, type AttachmentView, type LessonSection } from "@/lib/attachments";
import { Attachments } from "@/components/attachments";
import { LESSON_STATUS, type CentralContentRef, type CriteriaRef, type GradeSpan } from "@/lib/constants";
import { formatWeekday } from "@/lib/dates";
import { Alert, Button, Card, Field, Input, Select, Textarea, buttonClass, cn } from "@/components/ui";
import { SyllabusPicker } from "@/components/syllabus-picker";
import { ClassPicker, SubjectSelect } from "./shared";

/**
 * Formuläret för en lektion. Byggt för att få plats på en laptopskärm: detaljerna (datum, tid, ämne, klass)
 * ligger kompakt överst, texterna i två spalter, och läxa, kursplanekoppling och reflektion visas bara när
 * läraren väljer att lägga till dem. Varje ruta har egna filer.
 */
export function LessonForm({
  lesson,
  subjects,
  classes,
  areas,
  defaults,
  userId,
  files = [],
}: {
  userId: string;
  /** Lektionens filer (bara när en befintlig lektion redigeras). */
  files?: AttachmentView[];
  lesson?: Lesson & { classes?: ClassRef[] };
  subjects: Subject[];
  /** Klasserna i lärarens schema (Skapa schema). */
  classes: string[];
  areas: (Pick<AreaPlan, "id" | "title" | "subject_id" | "central_content"> & { classes?: ClassRef[] })[];
  defaults?: { areaId?: string; date?: string; subjectId?: string; startTime?: string; duration?: number; title?: string; classNames?: string[] };
}) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveLesson, undefined);
  const initialArea = lesson?.area_plan_id ?? defaults?.areaId ?? "";
  const [areaId, setAreaId] = useState(initialArea);
  const [subjectId, setSubjectId] = useState(
    lesson?.subject_id ?? defaults?.subjectId ?? areas.find((a) => a.id === initialArea)?.subject_id ?? "",
  );
  const [classNames, setClassNames] = useState<string[]>(
    lesson ? (lesson.classes ?? []).map((c) => c.name) : defaults?.classNames ?? (areas.find((a) => a.id === initialArea)?.classes ?? []).map((c) => c.name),
  );
  const subject = subjects.find((s) => s.id === subjectId);
  const span = (subject?.grade_span as GradeSpan) ?? null;
  const sameSubject = subjectId === (lesson?.subject_id ?? "");

  const filesIn = (s: LessonSection) => files.filter((f) => sectionOf(f) === s);
  const initialContent = (lesson?.central_content as CentralContentRef[] | null) ?? [];
  const initialCriteria = (lesson?.grading_criteria as CriteriaRef[] | null) ?? [];

  // Tillval som bara visas när läraren klickar i dem.
  const [showHomework, setShowHomework] = useState(!!lesson?.homework || filesIn("homework").length > 0);
  const [showSyllabus, setShowSyllabus] = useState(initialContent.length + initialCriteria.length > 0);
  const [showReflection, setShowReflection] = useState(!!lesson?.reflection);

  // En ny lektion från ett pass i schemat har redan datum, tid och längd: visa dem som en rad i stället för ett formulär.
  const fromSchedule = !lesson && !!defaults?.date && !!defaults?.startTime;
  const [editDetails, setEditDetails] = useState(!fromSchedule);

  const onAreaChange = (id: string) => {
    setAreaId(id);
    const a = areas.find((x) => x.id === id);
    if (a?.subject_id) setSubjectId(a.subject_id);
    if (a?.classes?.length) setClassNames(a.classes.map((c) => c.name));
  };

  const visibleAreas = subjectId ? areas.filter((a) => !a.subject_id || a.subject_id === subjectId || a.id === areaId) : areas;

  /** Filer i en ruta: direkt på lektionen om den finns, annars sparas de med lektionen. */
  const filesFor = (s: LessonSection) =>
    lesson ? (
      <Attachments parent={{ kind: "lesson", id: lesson.id }} section={s} userId={userId} files={filesIn(s)} compact />
    ) : (
      <Attachments userId={userId} files={[]} section={s} stageName="staged_files" compact />
    );

  return (
    <form action={action} className="pb-20">
      {lesson && <input type="hidden" name="id" value={lesson.id} />}

      <Card className="p-4 sm:p-5">
        <div className="grid gap-x-4 gap-y-3 lg:grid-cols-12">
          <Field label="Rubrik" htmlFor="title" className="lg:col-span-7">
            <Input id="title" name="title" required defaultValue={lesson?.title ?? defaults?.title} placeholder="t.ex. Introduktion till fotosyntes" autoFocus={!lesson} />
          </Field>
          <Field label="Områdesplanering" htmlFor="area_plan_id" className="lg:col-span-5">
            <Select id="area_plan_id" name="area_plan_id" value={areaId} onChange={(e) => onAreaChange(e.target.value)}>
              <option value="">Ingen områdesplanering</option>
              {visibleAreas.map((a) => (
                <option key={a.id} value={a.id}>{a.title}</option>
              ))}
            </Select>
          </Field>
        </div>

        {!editDetails && (
          <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl bg-slate-50 px-3 py-2 text-sm text-slate-600 ring-1 ring-slate-200 dark:bg-slate-800/40 dark:text-slate-300 dark:ring-slate-800">
            <CalendarDays className="size-4 shrink-0 text-accent-600 dark:text-accent-400" />
            <span className="font-medium capitalize text-slate-800 dark:text-slate-100">{formatWeekday(defaults!.date!)}</span>
            <span>{defaults?.startTime}{defaults?.duration ? ` · ${defaults.duration} min` : ""}</span>
            {subject && <span>{subject.name} {subject.grade_span.replace("-", "–")}</span>}
            {classNames.length > 0 && <span className="font-semibold">{classNames.join(", ")}</span>}
            <span className="text-xs text-slate-400">från ditt schema</span>
            <button type="button" onClick={() => setEditDetails(true)} className="ml-auto inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-accent-700 hover:bg-white dark:text-accent-300 dark:hover:bg-slate-800">
              <Pencil className="size-3.5" /> Ändra
            </button>
          </div>
        )}

        {/* Fälten finns alltid kvar i formuläret, även när de visas som en rad ovan. */}
        <div className={cn("mt-3 space-y-3", !editDetails && "hidden")}>
          <div className="grid gap-x-4 gap-y-3 sm:grid-cols-2 lg:grid-cols-12">
            <Field label="Datum" htmlFor="lesson_date" className="lg:col-span-3">
              <Input id="lesson_date" name="lesson_date" type="date" required defaultValue={lesson?.lesson_date ?? defaults?.date} />
            </Field>
            <Field label="Starttid" htmlFor="start_time" className="lg:col-span-2">
              <Input id="start_time" name="start_time" type="time" defaultValue={lesson?.start_time?.slice(0, 5) ?? defaults?.startTime ?? ""} />
            </Field>
            <Field label="Längd (min)" htmlFor="duration_minutes" className="lg:col-span-2">
              <Input id="duration_minutes" name="duration_minutes" type="number" min={5} max={600} step={5} defaultValue={lesson?.duration_minutes ?? defaults?.duration ?? 60} />
            </Field>
            <Field label="Ämne" htmlFor="subject_id" className={lesson ? "lg:col-span-3" : "lg:col-span-5"}>
              <SubjectSelect subjects={subjects} value={subjectId} onChange={setSubjectId} />
            </Field>
            {lesson && (
              <Field label="Status" htmlFor="status" className="lg:col-span-2">
                <Select id="status" name="status" defaultValue={lesson.status}>
                  {Object.entries(LESSON_STATUS).map(([k, v]) => (
                    <option key={k} value={k}>{v.label}</option>
                  ))}
                </Select>
              </Field>
            )}
          </div>
          <Field label="Klasser">
            <ClassPicker options={classes} selected={classNames} onChange={setClassNames} />
          </Field>
        </div>
      </Card>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <div className="space-y-4">
          <Box label="Lektionens mål" htmlFor="goals" files={filesFor("goals")}>
            <Textarea id="goals" name="goals" defaultValue={lesson?.goals ?? ""} placeholder="Eleverna ska kunna…" className="min-h-20 field-sizing-content max-h-80" />
          </Box>
          <Box label="Genomförande" htmlFor="content" hint="Tips: dela upp i start, arbete och avslut." files={filesFor("content")}>
            <Textarea
              id="content"
              name="content"
              defaultValue={lesson?.content ?? ""}
              className="min-h-44 field-sizing-content max-h-[32rem]"
              placeholder={"Start (10 min): …\nArbete (35 min): …\nAvslut (10 min): …"}
            />
          </Box>
        </div>
        <div className="space-y-4">
          <Box label="Material" htmlFor="materials" files={filesFor("materials")}>
            <Textarea id="materials" name="materials" defaultValue={lesson?.materials ?? ""} className="min-h-20 field-sizing-content max-h-80" placeholder="Läromedel, länkar, utrustning…" />
          </Box>
          <Box label="Anteckningar" htmlFor="notes" hint="Anpassningar, elever att tänka på, praktiska saker." files={filesFor("notes")}>
            <Textarea id="notes" name="notes" defaultValue={lesson?.notes ?? ""} className="min-h-20 field-sizing-content max-h-80" />
          </Box>
          {showHomework && (
            <Box
              label="Läxa"
              htmlFor="homework"
              files={filesFor("homework")}
              onRemove={filesIn("homework").length ? undefined : () => setShowHomework(false)}
              removeLabel="Ingen läxa"
            >
              <Textarea id="homework" name="homework" defaultValue={lesson?.homework ?? ""} className="min-h-16 field-sizing-content max-h-80" autoFocus={!lesson?.homework} placeholder="Vad ska eleverna göra till nästa gång?" />
            </Box>
          )}
          {lesson && showReflection && (
            <Box label="Reflektion efter lektionen" htmlFor="reflection" onRemove={lesson.reflection ? undefined : () => setShowReflection(false)}>
              <Textarea id="reflection" name="reflection" defaultValue={lesson.reflection ?? ""} className="min-h-20 field-sizing-content max-h-80" autoFocus={!lesson.reflection} placeholder="Vad fungerade? Vad ändrar du till nästa gång?" />
            </Box>
          )}
        </div>
      </div>

      {showSyllabus && (
        <Card className="mt-4 p-4 sm:p-5">
          <div className="mb-3 flex items-start justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Koppling till kursplanen</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">Hämtas direkt från Skolverket utifrån valt ämne och stadium.</p>
            </div>
            <RemoveButton label="Ta bort kopplingen" onClick={() => setShowSyllabus(false)} />
          </div>
          <SyllabusPicker
            key={subject?.skolverket_code ?? "none"}
            code={subject?.skolverket_code}
            span={span}
            initialContent={sameSubject ? initialContent : []}
            initialCriteria={sameSubject ? initialCriteria : []}
          />
        </Card>
      )}

      {(!showHomework || !showSyllabus || (lesson && !showReflection)) && (
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Lägg till:</span>
          {!showHomework && <AddButton icon={<House className="size-4" />} label="Läxa" onClick={() => setShowHomework(true)} />}
          {!showSyllabus && <AddButton icon={<BookOpenCheck className="size-4" />} label="Koppling till kursplanen" onClick={() => setShowSyllabus(true)} />}
          {lesson && !showReflection && <AddButton icon={<NotebookPen className="size-4" />} label="Reflektion" onClick={() => setShowReflection(true)} />}
        </div>
      )}

      {state?.error && <div className="mt-4"><Alert>{state.error}</Alert></div>}

      {/* Knapparna ligger alltid kvar längst ner i fönstret, så att man slipper scrolla för att spara. */}
      <div className="sticky bottom-0 z-10 -mx-4 mt-6 border-t border-slate-200 bg-white/90 px-4 py-3 backdrop-blur sm:-mx-8 sm:px-8 dark:border-slate-800 dark:bg-slate-950/90">
        <div className="flex justify-end gap-2">
          <Link href={lesson ? `/lektioner/${lesson.id}` : "/lektioner"} className={buttonClass({ variant: "secondary" })}>Avbryt</Link>
          <Button type="submit" disabled={pending}>{pending ? "Sparar…" : lesson ? "Spara ändringar" : "Skapa lektion"}</Button>
        </div>
      </div>
    </form>
  );
}

/** En ruta med rubrik, textfält och egna filer. */
function Box({
  label,
  htmlFor,
  hint,
  files,
  onRemove,
  removeLabel = "Ta bort",
  children,
}: {
  label: string;
  htmlFor: string;
  hint?: string;
  files?: ReactNode;
  onRemove?: () => void;
  removeLabel?: string;
  children: ReactNode;
}) {
  return (
    <Card className="p-4">
      <div className="mb-1.5 flex items-baseline justify-between gap-3">
        <label htmlFor={htmlFor} className="text-sm font-semibold text-slate-800 dark:text-slate-200">{label}</label>
        {onRemove ? <RemoveButton label={removeLabel} onClick={onRemove} /> : hint && <span className="truncate text-xs text-slate-400 dark:text-slate-500">{hint}</span>}
      </div>
      {children}
      {files && <div className="mt-2">{files}</div>}
    </Card>
  );
}

function AddButton({ icon, label, onClick }: { icon: ReactNode; label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex h-9 items-center gap-1.5 rounded-full bg-white px-3.5 text-sm font-medium text-slate-700 ring-1 ring-inset ring-slate-300 transition hover:bg-accent-50 hover:text-accent-800 hover:ring-accent-300 dark:bg-slate-900 dark:text-slate-300 dark:ring-slate-700 dark:hover:bg-accent-500/10 dark:hover:text-accent-200"
    >
      <Plus className="size-3.5" />
      {icon}
      {label}
    </button>
  );
}

function RemoveButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="inline-flex shrink-0 items-center gap-1 rounded-md px-1.5 py-0.5 text-xs text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200">
      <X className="size-3.5" /> {label}
    </button>
  );
}
