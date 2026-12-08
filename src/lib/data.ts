import "server-only";
import { requireUser } from "@/lib/supabase/server";
import type { Tables } from "@/lib/database.types";

export type Subject = Tables<"subjects">;
export type Block = Tables<"blocks">;
export type AreaPlan = Tables<"area_plans">;
export type Lesson = Tables<"lessons">;

export type AreaWithRefs = AreaPlan & { subject: Subject | null; block: Pick<Block, "id" | "title" | "color"> | null };
export type LessonWithRefs = Lesson & { subject: Subject | null; area: Pick<AreaPlan, "id" | "title"> | null };
export type BlockWithSubject = Block & { subject: Subject | null };

const AREA_SELECT = "*, subject:subjects(*), block:blocks(id,title,color)";
const LESSON_SELECT = "*, subject:subjects(*), area:area_plans(id,title)";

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
  return (data as AreaWithRefs[] | null) ?? [];
}

export async function getArea(id: string) {
  const { supabase } = await requireUser();
  const { data } = await supabase.from("area_plans").select(AREA_SELECT).eq("id", id).maybeSingle();
  return data as AreaWithRefs | null;
}

export async function getLessons(filter: { from?: string; to?: string; areaId?: string; limit?: number } = {}) {
  const { supabase } = await requireUser();
  let q = supabase.from("lessons").select(LESSON_SELECT).order("lesson_date").order("start_time", { nullsFirst: false });
  if (filter.from) q = q.gte("lesson_date", filter.from);
  if (filter.to) q = q.lte("lesson_date", filter.to);
  if (filter.areaId) q = q.eq("area_plan_id", filter.areaId);
  if (filter.limit) q = q.limit(filter.limit);
  const { data } = await q;
  return (data as LessonWithRefs[] | null) ?? [];
}

export async function getLesson(id: string) {
  const { supabase } = await requireUser();
  const { data } = await supabase.from("lessons").select(LESSON_SELECT).eq("id", id).maybeSingle();
  return data as LessonWithRefs | null;
}

export async function countLessonsByArea() {
  const { supabase } = await requireUser();
  const { data } = await supabase.from("lessons").select("area_plan_id").not("area_plan_id", "is", null);
  const counts = new Map<string, number>();
  for (const r of data ?? []) counts.set(r.area_plan_id!, (counts.get(r.area_plan_id!) ?? 0) + 1);
  return counts;
}
