"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/supabase/server";
import { ATTACHMENT_BUCKET, MAX_ATTACHMENT_BYTES, PARENT_COLUMN, isLessonSection, type AttachmentParent } from "@/lib/attachments";

const PARENT_KINDS = Object.keys(PARENT_COLUMN) as AttachmentParent["kind"][];

/**
 * Sparar uppgifterna om filer som webbläsaren redan har laddat upp till Storage.
 * Filerna laddas upp direkt från webbläsaren så att stora filer inte går via servern.
 */
export async function registerAttachments(
  parent: AttachmentParent,
  files: { path: string; name: string; mimeType: string | null; size: number; section?: string | null }[],
  section?: string | null,
): Promise<{ error?: string }> {
  const { supabase, user } = await requireUser();
  if (!PARENT_KINDS.includes(parent.kind)) return { error: "Okänd planering." };
  const rows = files.slice(0, 50).map((f) => ({
    block_id: parent.kind === "block" ? parent.id : null,
    area_plan_id: parent.kind === "area" ? parent.id : null,
    lesson_id: parent.kind === "lesson" ? parent.id : null,
    storage_path: String(f.path),
    name: String(f.name).slice(0, 255) || "fil",
    mime_type: f.mimeType ? String(f.mimeType).slice(0, 255) : null,
    size_bytes: Math.max(0, Math.min(Number(f.size) || 0, MAX_ATTACHMENT_BYTES)),
    // Rutan i lektionen (Material, Läxa …). Bara för lektioner.
    section: parent.kind === "lesson" && isLessonSection(f.section ?? section) ? (f.section ?? section)! : null,
  }));
  if (rows.some((r) => !r.storage_path.startsWith(`${user.id}/`))) return { error: "Ogiltig fil." };
  if (!rows.length) return {};
  let { error } = await supabase.from("attachments").insert(rows);
  if (error && /section/.test(error.message)) {
    // Databasen har inte kolumnen för rutor än: spara filerna utan ruta (de visas då under Material).
    ({ error } = await supabase.from("attachments").insert(rows.map(({ section: _s, ...r }) => (void _s, r))));
  }
  if (error) {
    // Städa bort filerna så att de inte blir liggande utan att synas.
    await supabase.storage.from(ATTACHMENT_BUCKET).remove(rows.map((r) => r.storage_path));
    return { error: "Kunde inte spara filerna. Försök igen." };
  }
  revalidatePath("/", "layout");
  return {};
}

export async function deleteAttachment(id: string) {
  const { supabase } = await requireUser();
  const { data } = await supabase.from("attachments").delete().eq("id", id).select("storage_path").maybeSingle();
  if (data) await supabase.storage.from(ATTACHMENT_BUCKET).remove([data.storage_path]);
  revalidatePath("/", "layout");
}
