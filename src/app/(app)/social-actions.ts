"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/supabase/server";
import type { FormState } from "./actions";
import { OWN_HREF, sharedHref, type PlanningType } from "@/lib/social-shared";

const TYPES: PlanningType[] = ["block", "area", "lesson"];
const isType = (t: unknown): t is PlanningType => TYPES.includes(t as PlanningType);
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function str(fd: FormData, key: string) {
  const v = fd.get(key);
  if (typeof v !== "string") return null;
  const t = v.trim();
  return t.length ? t : null;
}
function ids(fd: FormData, key: string) {
  return [...new Set(fd.getAll(key).map(String).filter((x) => UUID.test(x)))].slice(0, 100);
}
function refreshSocial() {
  revalidatePath("/vanner");
  revalidatePath("/chatt", "layout");
  revalidatePath("/grupper", "layout");
  revalidatePath("/delat", "layout");
}

// ---------- Vänner ----------

const FRIEND_RESULT: Record<string, FormState> = {
  sent: { ok: true },
  accepted: { ok: true },
  not_found: { error: "Det finns ingen lärare med den e-postadressen här. Be kollegan skapa ett konto först." },
  self: { error: "Det är din egen e-postadress." },
  already_friends: { error: "Ni är redan vänner." },
  already_sent: { error: "Du har redan skickat en förfrågan till den personen." },
};

export async function sendFriendRequest(_prev: FormState, fd: FormData): Promise<FormState> {
  const { supabase } = await requireUser();
  const email = str(fd, "email");
  if (!email || !email.includes("@") || email.length > 320) return { error: "Skriv en giltig e-postadress." };
  const { data, error } = await supabase.rpc("send_friend_request", { p_email: email });
  if (error) return { error: "Kunde inte skicka förfrågan. Försök igen." };
  refreshSocial();
  return FRIEND_RESULT[data] ?? { ok: true };
}

export async function respondFriendRequest(id: string, accept: boolean) {
  const { supabase } = await requireUser();
  await supabase.rpc("respond_friend_request", { p_id: id, p_accept: accept });
  refreshSocial();
}

/** Tar bort en vän, eller drar tillbaka en skickad förfrågan. Tidigare chattar finns kvar. */
export async function removeFriendship(id: string) {
  const { supabase } = await requireUser();
  await supabase.from("friendships").delete().eq("id", id);
  refreshSocial();
}

export async function openDirectChat(friendId: string) {
  const { supabase } = await requireUser();
  const { data, error } = await supabase.rpc("open_direct_chat", { p_friend: friendId });
  if (error || !data) return;
  redirect(`/chatt/${data}`);
}

// ---------- Grupper ----------

export async function createGroup(_prev: FormState, fd: FormData): Promise<FormState> {
  const { supabase } = await requireUser();
  const name = str(fd, "name");
  if (!name) return { error: "Ge gruppen ett namn." };
  const { data, error } = await supabase.rpc("create_group", {
    p_name: name.slice(0, 80),
    p_description: (str(fd, "description") ?? "").slice(0, 500),
    p_members: ids(fd, "members"),
  });
  if (error || !data) return { error: "Kunde inte skapa gruppen. Försök igen." };
  refreshSocial();
  redirect(`/grupper/${data}`);
}

export async function updateGroup(chatId: string, _prev: FormState, fd: FormData): Promise<FormState> {
  const { supabase } = await requireUser();
  const name = str(fd, "name");
  if (!name) return { error: "Ge gruppen ett namn." };
  const { error } = await supabase.rpc("update_group", { p_chat: chatId, p_name: name, p_description: str(fd, "description") ?? "" });
  if (error) return { error: "Kunde inte spara. Försök igen." };
  refreshSocial();
  return { ok: true };
}

export async function addGroupMembers(chatId: string, fd: FormData) {
  const { supabase } = await requireUser();
  const members = ids(fd, "members");
  if (!members.length) return;
  await supabase.rpc("add_group_members", { p_chat: chatId, p_members: members });
  refreshSocial();
}

export async function removeGroupMember(chatId: string, userId: string) {
  const { supabase } = await requireUser();
  await supabase.rpc("remove_group_member", { p_chat: chatId, p_user: userId });
  refreshSocial();
}

export async function leaveGroup(chatId: string) {
  const { supabase } = await requireUser();
  await supabase.rpc("leave_group", { p_chat: chatId });
  refreshSocial();
  redirect("/grupper");
}

// ---------- Dela och samplanera ----------

export async function sharePlanning(type: string, itemId: string, _prev: FormState, fd: FormData): Promise<FormState> {
  const { supabase } = await requireUser();
  let chatId = str(fd, "chat_id");
  if (!isType(type) || !chatId) return { error: "Välj en grupp eller vän att dela med." };
  // En vän som man inte har chattat med än: skapa samtalet först.
  if (chatId.startsWith("friend:")) {
    const { data } = await supabase.rpc("open_direct_chat", { p_friend: chatId.slice(7) });
    if (!data) return { error: "Kunde inte dela med vännen." };
    chatId = data;
  }
  const { error } = await supabase.rpc("share_planning", {
    p_chat: chatId,
    p_type: type,
    p_id: itemId,
    p_can_edit: fd.get("can_edit") === "on",
  });
  if (error) return { error: "Kunde inte dela planeringen." };
  revalidatePath("/", "layout");
  return { ok: true };
}

/** Delar en vald egen planering från gruppens sida. Värdet är "typ:id". */
export async function shareInChat(chatId: string, _prev: FormState, fd: FormData): Promise<FormState> {
  const [type, id] = (str(fd, "item") ?? "").split(":");
  if (!isType(type) || !UUID.test(id ?? "")) return { error: "Välj en planering att dela." };
  const inner = new FormData();
  inner.set("chat_id", chatId);
  if (fd.get("can_edit") === "on") inner.set("can_edit", "on");
  return sharePlanning(type, id, undefined, inner);
}

export async function unshare(shareId: string) {
  const { supabase } = await requireUser();
  await supabase.from("chat_shares").delete().eq("id", shareId);
  revalidatePath("/", "layout");
}

const FIELDS: Record<PlanningType, string[]> = {
  block: ["title", "description", "start_date", "end_date"],
  area: ["title", "description", "goals", "assessment", "status", "start_date", "end_date"],
  lesson: ["title", "lesson_date", "start_time", "duration_minutes", "goals", "content", "materials", "homework", "notes", "status"],
};

export async function saveSharedPlanning(type: string, id: string, _prev: FormState, fd: FormData): Promise<FormState> {
  const { supabase } = await requireUser();
  if (!isType(type)) return { error: "Okänd planering." };
  const fields: Record<string, string> = {};
  for (const key of FIELDS[type]) {
    const v = fd.get(key);
    if (typeof v === "string") fields[key] = v.trim().slice(0, 20000);
  }
  if (!fields.title) return { error: "Rubriken kan inte vara tom." };
  if (fields.start_date && fields.end_date && fields.end_date < fields.start_date) return { error: "Slutdatum kan inte vara före startdatum." };
  if (fields.duration_minutes && !/^\d{1,3}$/.test(fields.duration_minutes)) return { error: "Längden ska vara ett antal minuter." };
  const { error } = await supabase.rpc("update_planning", { p_type: type, p_id: id, p_fields: fields });
  if (error) return { error: error.message.includes("no_access") ? "Du får bara läsa den här planeringen." : "Kunde inte spara. Försök igen." };
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function addSharedLesson(areaId: string, _prev: FormState, fd: FormData): Promise<FormState> {
  const { supabase } = await requireUser();
  const title = str(fd, "title");
  const date = str(fd, "lesson_date");
  if (!title || !date) return { error: "Fyll i rubrik och datum." };
  const { data, error } = await supabase.rpc("add_shared_lesson", { p_area: areaId, p_title: title, p_date: date });
  if (error || !data) return { error: "Kunde inte lägga till lektionen." };
  revalidatePath("/", "layout");
  redirect(sharedHref("lesson", data));
}

export async function copyPlanning(type: string, id: string) {
  const { supabase } = await requireUser();
  if (!isType(type)) return;
  const { data, error } = await supabase.rpc("copy_planning", { p_type: type, p_id: id });
  if (error || !data) return;
  revalidatePath("/", "layout");
  redirect(`${OWN_HREF[type]}/${data}`);
}
