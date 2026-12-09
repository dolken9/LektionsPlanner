"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/supabase/server";
import { GRADE_SPANS, SKOLVERKET_SUBJECTS, COLOR_KEYS, type GradeSpan } from "@/lib/constants";
import type { Database, Json } from "@/lib/database.types";
import { normalizeHost } from "@/lib/skola24";
import { safeHtml } from "@/lib/skolverket";
import { classKey, isClassColorKey, uniqueClassNames } from "@/lib/class-colors";
import { registerAttachments } from "./attachment-actions";
import { ATTACHMENT_BUCKET, PARENT_COLUMN, type AttachmentParent } from "@/lib/attachments";

export type FormState = { error?: string; ok?: boolean } | undefined;

function str(fd: FormData, key: string) {
  const v = fd.get(key);
  if (typeof v !== "string") return null;
  const t = v.trim();
  return t.length ? t : null;
}
function int(fd: FormData, key: string) {
  const v = str(fd, key);
  if (v === null) return null;
  const n = Number(v);
  return Number.isFinite(n) ? Math.round(n) : null;
}
function parseArray(fd: FormData, key: string): unknown[] {
  const v = str(fd, key);
  if (!v) return [];
  try {
    const parsed = JSON.parse(v);
    return Array.isArray(parsed) ? parsed.slice(0, 200) : [];
  } catch {
    return [];
  }
}
/** Validerar kopplat centralt innehåll: [{ section, text }]. */
function contentRefs(fd: FormData): Json {
  return parseArray(fd, "central_content")
    .filter((x): x is { section: string; text: string } => {
      const o = x as Record<string, unknown>;
      return typeof o?.section === "string" && typeof o?.text === "string";
    })
    .map((x) => ({ section: x.section.slice(0, 300), text: x.text.slice(0, 2000) }));
}
/** Validerar kopplade betygskriterier och tvättar HTML:en. */
function criteriaRefs(fd: FormData): Json {
  return parseArray(fd, "grading_criteria")
    .filter((x) => typeof (x as Record<string, unknown>)?.year === "string")
    .map((x) => {
      const o = x as Record<string, unknown>;
      const out: { [k: string]: Json } = { year: String(o.year).slice(0, 10), index: Number(o.index) || 0 };
      for (const k of ["E", "C", "A"]) if (typeof o[k] === "string") out[k] = safeHtml((o[k] as string).slice(0, 4000));
      return out;
    });
}
function dbError(message: string) {
  if (message.includes("classes_subject_id_name_key")) return "Klassen finns redan i det här ämnet.";
  if (message.includes("dates_valid")) return "Slutdatum kan inte vara före startdatum.";
  if (message.includes("duplicate key")) return "Det finns redan ett sådant ämne.";
  if (message.includes("row-level security")) return "Du har inte behörighet att spara det här.";
  return "Kunde inte spara. Försök igen.";
}

// ---------- Profil & ämnen ----------

export async function completeOnboarding(_prev: FormState, fd: FormData): Promise<FormState> {
  const { supabase, user } = await requireUser();
  const fullName = str(fd, "full_name");
  const school = str(fd, "school");
  const spans = fd.getAll("grade_spans").map(String).filter((s): s is GradeSpan => GRADE_SPANS.includes(s as GradeSpan));
  const picked = fd.getAll("subjects").map(String); // "KOD|SPAN"

  if (spans.length === 0) return { error: "Välj minst ett stadium." };
  if (picked.length === 0) return { error: "Välj minst ett ämne som du undervisar i." };

  const { error: pErr } = await supabase
    .from("profiles")
    .upsert({ id: user.id, full_name: fullName, school, grade_spans: spans, onboarded: true });
  if (pErr) return { error: dbError(pErr.message) };

  const rows = picked
    .map((p, i) => {
      const [code, span] = p.split("|");
      const s = SKOLVERKET_SUBJECTS.find((x) => x.code === code);
      if (!s || !GRADE_SPANS.includes(span as GradeSpan)) return null;
      return { user_id: user.id, skolverket_code: s.code, name: s.name, grade_span: span, color: COLOR_KEYS[i % (COLOR_KEYS.length - 1)] };
    })
    .filter((r) => r !== null);

  if (rows.length) {
    const { error } = await supabase.from("subjects").upsert(rows, { onConflict: "user_id,name,grade_span", ignoreDuplicates: true });
    if (error) return { error: dbError(error.message) };
  }
  revalidatePath("/", "layout");
  redirect("/oversikt");
}

export async function saveProfile(_prev: FormState, fd: FormData): Promise<FormState> {
  const { supabase, user } = await requireUser();
  const spans = fd.getAll("grade_spans").map(String).filter((s) => GRADE_SPANS.includes(s as GradeSpan));
  const { error } = await supabase
    .from("profiles")
    .update({ full_name: str(fd, "full_name"), school: str(fd, "school"), grade_spans: spans })
    .eq("id", user.id);
  if (error) return { error: dbError(error.message) };
  revalidatePath("/", "layout");
  return { ok: true };
}

/** Sparar vilken kommun och skola i Skola24 som läraren hämtar klassscheman från. */
export async function saveSkola24(_prev: FormState, fd: FormData): Promise<FormState> {
  const { supabase, user } = await requireUser();
  const host = normalizeHost(str(fd, "skola24_host"));
  const unitGuid = str(fd, "skola24_unit_guid");
  const unitName = str(fd, "skola24_unit_name");
  if (!host) return { error: "Skriv kommunens Skola24-adress, t.ex. goteborg.skola24.se." };
  if (!unitGuid || unitGuid.length > 100) return { error: "Välj din skola i listan." };
  const update: Database["public"]["Tables"]["profiles"]["Update"] = {
    skola24_host: host,
    skola24_unit_guid: unitGuid,
    skola24_unit_name: unitName?.slice(0, 200) ?? null,
  };
  // Fyll i skolans namn i profilen om läraren vill det.
  if (unitName && fd.get("set_school") === "on") update.school = unitName.slice(0, 200);
  const { error } = await supabase.from("profiles").update(update).eq("id", user.id);
  if (error) return { error: dbError(error.message) };
  revalidatePath("/", "layout");
  return { ok: true };
}

// ---------- Lärarens schema ----------

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

/** Lägger till en lektion från en klass schema i lärarens eget veckoschema. */
export async function addScheduleSlot(fd: FormData) {
  const { supabase } = await requireUser();
  const weekday = int(fd, "weekday");
  const start = str(fd, "start");
  const end = str(fd, "end");
  const title = str(fd, "title");
  const className = str(fd, "class_name") ?? "";
  if (!weekday || weekday < 1 || weekday > 7 || !start || !end || !TIME.test(start) || !TIME.test(end) || end <= start || !title) return;
  const subjectId = str(fd, "subject_id");
  const classId = str(fd, "class_id");
  await supabase.from("schedule_slots").upsert(
    {
      weekday,
      start_time: start,
      end_time: end,
      title: title.slice(0, 200),
      class_name: className.slice(0, 60),
      room: str(fd, "room")?.slice(0, 100) ?? null,
      details: str(fd, "details")?.slice(0, 300) ?? null,
      subject_id: subjectId,
      class_id: classId,
    },
    { onConflict: "user_id,weekday,start_time,end_time,title,class_name", ignoreDuplicates: true },
  );
  revalidatePath("/skapa-schema");
  revalidatePath("/lektioner");
}

/** Tar bort ett pass ur lärarens schema. */
export async function removeScheduleSlot(fd: FormData) {
  const { supabase } = await requireUser();
  const id = str(fd, "id");
  if (!id) return;
  await supabase.from("schedule_slots").delete().eq("id", id);
  revalidatePath("/skapa-schema");
  revalidatePath("/lektioner");
}

/** Väljer om lärarens schema färgas efter ämne eller klass. */
export async function setScheduleColorBy(by: string) {
  const { supabase, user } = await requireUser();
  if (by !== "subject" && by !== "class") return;
  await supabase.from("profiles").update({ schedule_color_by: by }).eq("id", user.id);
  revalidatePath("/skapa-schema");
  revalidatePath("/lektioner");
}

/** Sätter en egen färg på en klass i lärarens schema (t.ex. 7A blå). */
export async function setClassColor(className: string, colorKey: string) {
  const { supabase } = await requireUser();
  const key = classKey(className);
  if (!key || !isClassColorKey(colorKey)) return;
  await supabase.from("class_colors").upsert({ class_key: key, color: colorKey, updated_at: new Date().toISOString() }, { onConflict: "user_id,class_key" });
  revalidatePath("/skapa-schema");
  revalidatePath("/lektioner");
}

export async function addSubject(_prev: FormState, fd: FormData): Promise<FormState> {
  const { supabase } = await requireUser();
  const code = str(fd, "code");
  const span = str(fd, "grade_span");
  const custom = str(fd, "custom_name");
  const colorKey = str(fd, "color") ?? "indigo";
  if (!span || !GRADE_SPANS.includes(span as GradeSpan)) return { error: "Välj stadium." };
  const sv = SKOLVERKET_SUBJECTS.find((s) => s.code === code);
  const name = sv?.name ?? custom;
  if (!name) return { error: "Välj ett ämne eller skriv ett eget namn." };
  const { error } = await supabase.from("subjects").insert({
    skolverket_code: sv?.code ?? null,
    name,
    grade_span: span,
    color: COLOR_KEYS.includes(colorKey as never) ? colorKey : "indigo",
  });
  if (error) return { error: dbError(error.message) };
  revalidatePath("/amnen");
  return { ok: true };
}

export async function updateSubjectColor(id: string, colorKey: string) {
  const { supabase } = await requireUser();
  if (!COLOR_KEYS.includes(colorKey as never)) return;
  await supabase.from("subjects").update({ color: colorKey }).eq("id", id);
  revalidatePath("/", "layout");
}

export async function deleteSubject(id: string) {
  const { supabase } = await requireUser();
  await supabase.from("subjects").delete().eq("id", id);
  revalidatePath("/", "layout");
}

// ---------- Klasser ----------

/** Delar upp t.ex. "7A, 7B 9C" i ["7A", "7B", "9C"]. */
function parseClassNames(input: string | null) {
  if (!input) return [];
  const names = input
    .split(/[,;\s]+/)
    .map((n) => n.trim().toUpperCase())
    .filter((n) => n.length > 0 && n.length <= 40);
  return [...new Set(names)].slice(0, 50);
}

export async function addClasses(subjectId: string, fd: FormData) {
  const { supabase } = await requireUser();
  const names = parseClassNames(str(fd, "names"));
  if (!names.length) return;
  await supabase
    .from("classes")
    .upsert(names.map((name) => ({ subject_id: subjectId, name })), { onConflict: "subject_id,name", ignoreDuplicates: true });
  revalidatePath("/", "layout");
}

export async function deleteClass(id: string) {
  const { supabase } = await requireUser();
  await supabase.from("classes").delete().eq("id", id);
  revalidatePath("/", "layout");
}

/**
 * Sparar vilka klasser en lektion/områdesplanering gäller. Klasserna väljs bland klasserna i
 * lärarens schema (Skapa schema) och sparas med sitt korta namn (7A, 8B) utan koppling till ämne.
 */
async function syncClasses(
  supabase: Awaited<ReturnType<typeof requireUser>>["supabase"],
  kind: "lesson" | "area",
  ownerId: string,
  subjectId: string | null,
  requested: string[],
) {
  const names = uniqueClassNames(requested.map((n) => n.slice(0, 40))).slice(0, 40);
  const ids = names.length ? await classIdsFor(supabase, names, subjectId) : [];
  if (kind === "lesson") {
    await supabase.from("lesson_classes").delete().eq("lesson_id", ownerId);
    if (ids.length) await supabase.from("lesson_classes").insert(ids.map((class_id) => ({ lesson_id: ownerId, class_id })));
  } else {
    await supabase.from("area_plan_classes").delete().eq("area_plan_id", ownerId);
    if (ids.length) await supabase.from("area_plan_classes").insert(ids.map((class_id) => ({ area_plan_id: ownerId, class_id })));
  }
}

/** Hittar (eller skapar) lärarens klass för varje namn. "9 C" och "9C" blir samma klass. */
async function classIdsFor(supabase: Supabase, names: string[], subjectId: string | null): Promise<string[]> {
  const { data: existing } = await supabase.from("classes").select("id, name, subject_id");
  const all = existing ?? [];
  const find = (name: string) => {
    const same = all.filter((c) => classKey(c.name) === classKey(name));
    return same.find((c) => c.subject_id === null) ?? null;
  };
  const missing = names.filter((n) => !find(n));
  if (missing.length) {
    const { data: created, error } = await supabase
      .from("classes")
      .insert(missing.map((name) => ({ name, subject_id: null })))
      .select("id, name, subject_id");
    if (created) all.push(...created);
    if (error) {
      // Databasen är inte uppdaterad än (klasser måste då ha ett ämne): använd en befintlig klass med samma namn.
      return names
        .map((n) => {
          const same = all.filter((c) => classKey(c.name) === classKey(n));
          return (same.find((c) => c.subject_id === subjectId) ?? same[0])?.id ?? null;
        })
        .filter((id): id is string => !!id);
    }
  }
  return names.map((n) => find(n)?.id).filter((id): id is string => !!id);
}

function classNames(fd: FormData) {
  return fd.getAll("class_names").map(String).map((s) => s.trim()).filter(Boolean);
}

/** Filer som laddades upp i formuläret för en ny planering innan den var sparad. */
function stagedFiles(fd: FormData) {
  // Varje ruta i formuläret (Material, Läxa …) har ett eget dolt fält med samma namn.
  return fd
    .getAll("staged_files")
    .flatMap((v) => {
      try {
        const parsed = JSON.parse(String(v));
        return Array.isArray(parsed) ? parsed : [];
      } catch {
        return [];
      }
    })
    .filter((x): x is { path: string; name: string; mimeType: string | null; size: number; section?: string | null } => {
      const o = x as Record<string, unknown>;
      return typeof o?.path === "string" && typeof o?.name === "string";
    })
    .slice(0, 50);
}

type Supabase = Awaited<ReturnType<typeof requireUser>>["supabase"];

/** Tar bort filerna i Storage för en planering som ska raderas (raderna försvinner via cascade). */
async function removeAttachmentFiles(supabase: Supabase, kind: AttachmentParent["kind"], id: string) {
  const { data } = await supabase.from("attachments").select("storage_path").eq(PARENT_COLUMN[kind], id);
  if (data?.length) await supabase.storage.from(ATTACHMENT_BUCKET).remove(data.map((r) => r.storage_path));
}

// ---------- Block ----------

export async function saveBlock(_prev: FormState, fd: FormData): Promise<FormState> {
  const { supabase } = await requireUser();
  const id = str(fd, "id");
  const title = str(fd, "title");
  const start = str(fd, "start_date");
  const end = str(fd, "end_date");
  if (!title || !start || !end) return { error: "Fyll i namn, startdatum och slutdatum." };
  const row = {
    title,
    description: str(fd, "description"),
    subject_id: str(fd, "subject_id"),
    grade: int(fd, "grade"),
    start_date: start,
    end_date: end,
    color: str(fd, "color") ?? "indigo",
  };
  const res = id
    ? await supabase.from("blocks").update(row).eq("id", id).select("id").single()
    : await supabase.from("blocks").insert(row).select("id").single();
  if (res.error) return { error: dbError(res.error.message) };
  revalidatePath("/", "layout");
  redirect(`/block/${res.data.id}`);
}

export async function deleteBlock(id: string) {
  const { supabase } = await requireUser();
  await removeAttachmentFiles(supabase, "block", id);
  await supabase.from("blocks").delete().eq("id", id);
  revalidatePath("/", "layout");
  redirect("/block");
}

// ---------- Områdesplaneringar ----------

export async function saveArea(_prev: FormState, fd: FormData): Promise<FormState> {
  const { supabase } = await requireUser();
  const id = str(fd, "id");
  const title = str(fd, "title");
  const start = str(fd, "start_date");
  const end = str(fd, "end_date");
  if (!title || !start || !end) return { error: "Fyll i namn, startdatum och slutdatum." };
  const row = {
    title,
    description: str(fd, "description"),
    subject_id: str(fd, "subject_id"),
    block_id: str(fd, "block_id"),
    grade: int(fd, "grade"),
    start_date: start,
    end_date: end,
    goals: str(fd, "goals"),
    assessment: str(fd, "assessment"),
    status: str(fd, "status") ?? "planerad",
    central_content: contentRefs(fd),
    grading_criteria: criteriaRefs(fd),
  };
  const res = id
    ? await supabase.from("area_plans").update(row).eq("id", id).select("id").single()
    : await supabase.from("area_plans").insert(row).select("id").single();
  if (res.error) return { error: dbError(res.error.message) };
  await syncClasses(supabase, "area", res.data.id, row.subject_id, classNames(fd));
  revalidatePath("/", "layout");
  redirect(`/omraden/${res.data.id}`);
}

export async function deleteArea(id: string) {
  const { supabase } = await requireUser();
  await removeAttachmentFiles(supabase, "area", id);
  await supabase.from("area_plans").delete().eq("id", id);
  revalidatePath("/", "layout");
  redirect("/omraden");
}

// ---------- Lektioner ----------

export async function saveLesson(_prev: FormState, fd: FormData): Promise<FormState> {
  const { supabase } = await requireUser();
  const id = str(fd, "id");
  const title = str(fd, "title");
  const date = str(fd, "lesson_date");
  if (!title || !date) return { error: "Fyll i rubrik och datum." };
  const row = {
    title,
    lesson_date: date,
    start_time: str(fd, "start_time"),
    duration_minutes: int(fd, "duration_minutes"),
    subject_id: str(fd, "subject_id"),
    area_plan_id: str(fd, "area_plan_id"),
    goals: str(fd, "goals"),
    content: str(fd, "content"),
    materials: str(fd, "materials"),
    homework: str(fd, "homework"),
    notes: str(fd, "notes"),
    reflection: str(fd, "reflection"),
    status: str(fd, "status") ?? "planerad",
    central_content: contentRefs(fd),
    grading_criteria: criteriaRefs(fd),
  };
  const res = id
    ? await supabase.from("lessons").update(row).eq("id", id).select("id").single()
    : await supabase.from("lessons").insert(row).select("id").single();
  if (res.error) return { error: dbError(res.error.message) };
  await syncClasses(supabase, "lesson", res.data.id, row.subject_id, classNames(fd));
  const staged = stagedFiles(fd);
  if (staged.length) await registerAttachments({ kind: "lesson", id: res.data.id }, staged);
  revalidatePath("/", "layout");
  redirect(`/lektioner/${res.data.id}`);
}

export async function setLessonStatus(id: string, status: string) {
  const { supabase } = await requireUser();
  if (!["planerad", "genomford", "installd"].includes(status)) return;
  await supabase.from("lessons").update({ status }).eq("id", id);
  revalidatePath("/", "layout");
}

export async function duplicateLesson(id: string) {
  const { supabase } = await requireUser();
  const { data: l } = await supabase.from("lessons").select("*").eq("id", id).single();
  if (!l) return;
  const { id: _id, created_at: _c, updated_at: _u, user_id: _uid, ...rest } = l;
  void _id; void _c; void _u; void _uid;
  const { data } = await supabase
    .from("lessons")
    .insert({ ...rest, title: `${l.title} (kopia)`, status: "planerad", reflection: null })
    .select("id")
    .single();
  if (data) {
    const { data: links } = await supabase.from("lesson_classes").select("class_id").eq("lesson_id", id);
    if (links?.length) await supabase.from("lesson_classes").insert(links.map((x) => ({ lesson_id: data.id, class_id: x.class_id })));
    await copyAttachments(supabase, id, data.id);
  }
  revalidatePath("/", "layout");
  if (data) redirect(`/lektioner/${data.id}/redigera`);
}

/** Kopierar en lektions filer till en ny lektion (vid duplicering). */
async function copyAttachments(supabase: Supabase, fromLessonId: string, toLessonId: string) {
  const { data: files } = await supabase.from("attachments").select("*").eq("lesson_id", fromLessonId);
  for (const f of files ?? []) {
    const parts = f.storage_path.split("/");
    const path = [parts[0], crypto.randomUUID(), parts.at(-1)].join("/");
    const { error } = await supabase.storage.from(ATTACHMENT_BUCKET).copy(f.storage_path, path);
    if (error) continue;
    const row = { lesson_id: toLessonId, storage_path: path, name: f.name, mime_type: f.mime_type, size_bytes: f.size_bytes };
    const { error: insErr } = await supabase.from("attachments").insert({ ...row, section: f.section ?? null });
    if (insErr && /section/.test(insErr.message)) await supabase.from("attachments").insert(row);
  }
}

export async function deleteLesson(id: string) {
  const { supabase } = await requireUser();
  await removeAttachmentFiles(supabase, "lesson", id);
  await supabase.from("lessons").delete().eq("id", id);
  revalidatePath("/", "layout");
  redirect("/lektioner");
}

// ---------- Koppla befintliga planeringar i efterhand ----------

const MAX_LINK = 200;

/**
 * Kopplar områdesplaneringar till ett block (eller gör dem fristående med blockId = null).
 * Områden utan ämne får blockets ämne, så att de hamnar rätt i filtreringar.
 */
export async function linkAreasToBlock(blockId: string | null, areaIds: string[]) {
  const { supabase } = await requireUser();
  const ids = [...new Set(areaIds)].slice(0, MAX_LINK);
  if (!ids.length) return;
  if (blockId) {
    const { data: block } = await supabase.from("blocks").select("id, subject_id").eq("id", blockId).maybeSingle();
    if (!block) return;
    await supabase.from("area_plans").update({ block_id: block.id }).in("id", ids);
    if (block.subject_id) {
      await supabase.from("area_plans").update({ subject_id: block.subject_id }).in("id", ids).is("subject_id", null);
    }
  } else {
    await supabase.from("area_plans").update({ block_id: null }).in("id", ids);
  }
  revalidatePath("/", "layout");
}

/**
 * Kopplar lektioner till en områdesplanering (eller kopplar loss dem med areaId = null).
 * Lektioner utan ämne får områdets ämne, och lektioner utan klasser får områdets klasser,
 * på samma sätt som när man väljer område i lektionsformuläret.
 */
export async function linkLessonsToArea(areaId: string | null, lessonIds: string[]) {
  const { supabase } = await requireUser();
  const ids = [...new Set(lessonIds)].slice(0, MAX_LINK);
  if (!ids.length) return;
  if (!areaId) {
    await supabase.from("lessons").update({ area_plan_id: null }).in("id", ids);
    revalidatePath("/", "layout");
    return;
  }
  const { data: area } = await supabase
    .from("area_plans")
    .select("id, subject_id, area_plan_classes(class_id)")
    .eq("id", areaId)
    .maybeSingle();
  if (!area) return;
  await supabase.from("lessons").update({ area_plan_id: area.id }).in("id", ids);
  if (area.subject_id) {
    await supabase.from("lessons").update({ subject_id: area.subject_id }).in("id", ids).is("subject_id", null);
    const areaClasses = (area.area_plan_classes ?? []).map((x) => x.class_id);
    if (areaClasses.length) {
      const { data: lessons } = await supabase
        .from("lessons")
        .select("id, subject_id, lesson_classes(class_id)")
        .in("id", ids);
      const rows = (lessons ?? [])
        .filter((l) => l.subject_id === area.subject_id && !(l.lesson_classes ?? []).length)
        .flatMap((l) => areaClasses.map((class_id) => ({ lesson_id: l.id, class_id })));
      if (rows.length) await supabase.from("lesson_classes").insert(rows);
    }
  }
  revalidatePath("/", "layout");
}

/** Byter (eller tar bort) blocket för en enskild områdesplanering. */
export async function setAreaBlock(areaId: string, blockId: string | null) {
  await linkAreasToBlock(blockId, [areaId]);
}

/** Byter (eller tar bort) områdesplaneringen för en enskild lektion. */
export async function setLessonArea(lessonId: string, areaId: string | null) {
  await linkLessonsToArea(areaId, [lessonId]);
}
