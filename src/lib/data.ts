import "server-only";
import { requireUser } from "@/lib/supabase/server";
import type { Tables } from "@/lib/database.types";
import { uniqueClassNames, type ScheduleColors } from "@/lib/class-colors";
import { ATTACHMENT_BUCKET, PARENT_COLUMN, type AttachmentParent, type AttachmentView } from "@/lib/attachments";

export type Subject = Tables<"subjects">;
export type Block = Tables<"blocks">;
export type AreaPlan = Tables<"area_plans">;
export type Lesson = Tables<"lessons">;
export type SchoolClass = Tables<"classes">;
export type ClassRef = Pick<SchoolClass, "id" | "name">;

export type AreaWithRefs = AreaPlan & { subject: Subject | null; block: Pick<Block, "id" | "title" | "color"> | null; classes: ClassRef[] };
export type LessonWithRefs = Lesson & { subject: Subject | null; area: Pick<AreaPlan, "id" | "title"> | null; classes: ClassRef[] };
export type BlockWithSubject = Block & { subject: Subject | null };

const AREA_SELECT = "*, subject:subjects(*), block:blocks(id,title,color), classes(id,name)";
const LESSON_SELECT = "*, subject:subjects(*), area:area_plans(id,title), classes(id,name)";

/** Sorterar klassnamn naturligt: 7A, 7B, 9C, 10A. */
export function sortClasses<T extends { name: string }>(list: T[]): T[] {
  return [...list].sort((a, b) => a.name.localeCompare(b.name, "sv", { numeric: true }));
}
function withSortedClasses<T extends { classes?: ClassRef[] | null }>(row: T): T & { classes: ClassRef[] } {
  return { ...row, classes: sortClasses(row.classes ?? []) };
}

export async function getProfile() {
  const { supabase, user } = await requireUser();
  const { data } = await supabase.from("profiles").select("*").maybeSingle();
  return { profile: data, user };
}

export async function getSubjects(): Promise<Subject[]> {
  const { supabase } = await requireUser();
  const { data } = await supabase.from("subjects").select("*").order("grade_span").order("name");
  return data ?? [];
}

/** Lärarens klasser i alla ämnen. */
export async function getClasses(): Promise<SchoolClass[]> {
  const { supabase } = await requireUser();
  const { data } = await supabase.from("classes").select("*");
  return sortClasses(data ?? []);
}

export async function getBlocks(): Promise<BlockWithSubject[]> {
  const { supabase } = await requireUser();
  const { data } = await supabase.from("blocks").select("*, subject:subjects(*)").order("start_date");
  return (data as BlockWithSubject[] | null) ?? [];
}

export async function getBlock(id: string) {
  const { supabase } = await requireUser();
  const { data } = await supabase.from("blocks").select("*, subject:subjects(*)").eq("id", id).maybeSingle();
  return data as BlockWithSubject | null;
}

export async function getAreas(filter?: { blockId?: string }): Promise<AreaWithRefs[]> {
  const { supabase } = await requireUser();
  let q = supabase.from("area_plans").select(AREA_SELECT).order("start_date");
  if (filter?.blockId) q = q.eq("block_id", filter.blockId);
  const { data } = await q;
  return ((data ?? []) as unknown as AreaWithRefs[]).map(withSortedClasses);
}

export async function getArea(id: string) {
  const { supabase } = await requireUser();
  const { data } = await supabase.from("area_plans").select(AREA_SELECT).eq("id", id).maybeSingle();
  return data ? withSortedClasses(data as unknown as AreaWithRefs) : null;
}

export async function getLessons(filter: { from?: string; to?: string; areaId?: string; limit?: number } = {}) {
  const { supabase } = await requireUser();
  let q = supabase.from("lessons").select(LESSON_SELECT).order("lesson_date").order("start_time", { nullsFirst: false });
  if (filter.from) q = q.gte("lesson_date", filter.from);
  if (filter.to) q = q.lte("lesson_date", filter.to);
  if (filter.areaId) q = q.eq("area_plan_id", filter.areaId);
  if (filter.limit) q = q.limit(filter.limit);
  const { data } = await q;
  return ((data ?? []) as unknown as LessonWithRefs[]).map(withSortedClasses);
}

export async function getLesson(id: string) {
  const { supabase } = await requireUser();
  const { data } = await supabase.from("lessons").select(LESSON_SELECT).eq("id", id).maybeSingle();
  return data ? withSortedClasses(data as unknown as LessonWithRefs) : null;
}

export async function countLessonsByArea() {
  const { supabase } = await requireUser();
  const { data } = await supabase.from("lessons").select("area_plan_id").not("area_plan_id", "is", null);
  const counts = new Map<string, number>();
  for (const r of data ?? []) counts.set(r.area_plan_id!, (counts.get(r.area_plan_id!) ?? 0) + 1);
  return counts;
}

/** Kortfattade lektioner att välja bland när man kopplar befintliga lektioner till ett område. */
export type LessonOption = Pick<Lesson, "id" | "title" | "lesson_date" | "subject_id" | "area_plan_id"> & {
  subject: Pick<Subject, "name" | "grade_span" | "color"> | null;
  area: Pick<AreaPlan, "id" | "title"> | null;
};
export async function getLessonOptions(): Promise<LessonOption[]> {
  const { supabase } = await requireUser();
  const { data } = await supabase
    .from("lessons")
    .select("id, title, lesson_date, subject_id, area_plan_id, subject:subjects(name,grade_span,color), area:area_plans(id,title)")
    .order("lesson_date", { ascending: false })
    .limit(1000);
  return (data as unknown as LessonOption[] | null) ?? [];
}

export type ScheduleSlot = Tables<"schedule_slots">;

/** Lärarens eget veckoschema, sorterat på dag och tid. */
export async function getScheduleSlots(): Promise<ScheduleSlot[]> {
  const { supabase } = await requireUser();
  const { data } = await supabase.from("schedule_slots").select("*").order("weekday").order("start_time");
  return data ?? [];
}

/**
 * Klasserna i lärarens schema från Skapa schema, med korta namn som "7A" och "8B".
 * Samma klass skrivs ibland olika ("9 C" och "9C") och räknas då bara en gång.
 */
export async function getScheduleClassNames(): Promise<string[]> {
  const { supabase } = await requireUser();
  const { data } = await supabase.from("schedule_slots").select("class_name");
  return uniqueClassNames((data ?? []).map((s) => s.class_name));
}

/** Hur lärarens schema färgas (efter ämne eller klass) och de klassfärger läraren har valt. */
export async function getScheduleColors(): Promise<ScheduleColors> {
  const { supabase } = await requireUser();
  const [{ data: profile }, { data: rows }] = await Promise.all([
    supabase.from("profiles").select("schedule_color_by").maybeSingle(),
    supabase.from("class_colors").select("class_key, color"),
  ]);
  return {
    by: profile?.schedule_color_by === "class" ? "class" : "subject",
    classColors: Object.fromEntries((rows ?? []).map((r) => [r.class_key, r.color])),
  };
}

// ---------- Bifogade filer ----------

export type { AttachmentView } from "@/lib/attachments";

/**
 * Filer för ett block, en områdesplanering eller en lektion. Länkarna gäller en timme, eller
 * `linkSeconds` sekunder (t.ex. ett år för utskrift, PDF och mejl så att länkarna går att klicka på senare).
 */
export async function getAttachments(parent: AttachmentParent, linkSeconds = 60 * 60): Promise<AttachmentView[]> {
  const { supabase } = await requireUser();
  const { data } = await supabase
    .from("attachments")
    .select("*")
    .eq(PARENT_COLUMN[parent.kind], parent.id)
    .order("created_at");
  const rows = data ?? [];
  if (!rows.length) return [];
  const { data: signed } = await supabase.storage
    .from(ATTACHMENT_BUCKET)
    .createSignedUrls(rows.map((r) => r.storage_path), linkSeconds);
  const urls = new Map((signed ?? []).map((s) => [s.path, s.signedUrl]));
  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    mimeType: r.mime_type,
    sizeBytes: r.size_bytes,
    createdAt: r.created_at,
    url: urls.get(r.storage_path) ?? null,
    section: (r as { section?: string | null }).section ?? null,
  }));
}
