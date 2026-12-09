import "server-only";
import { requireUser } from "@/lib/supabase/server";
import type { Database } from "@/lib/database.types";

type Fn<K extends keyof Database["public"]["Functions"]> = Database["public"]["Functions"][K]["Returns"];

export type Friend = Fn<"list_friends">[number];
export type ChatSummary = Fn<"list_chats">[number];
export type ChatPerson = Fn<"chat_people">[number];
export type SharedPlanning = Fn<"chat_shared_plannings">[number];
export type SharedWithMe = Fn<"shared_with_me">[number];
export type PlanningShare = Fn<"planning_shares">[number];

export * from "@/lib/social-shared";
import type { PlanningType } from "@/lib/social-shared";

export async function getFriends(): Promise<Friend[]> {
  const { supabase } = await requireUser();
  const { data } = await supabase.rpc("list_friends");
  return data ?? [];
}

export async function getChats(): Promise<ChatSummary[]> {
  const { supabase } = await requireUser();
  const { data } = await supabase.rpc("list_chats");
  return data ?? [];
}

export async function getChat(id: string) {
  const { supabase, user } = await requireUser();
  const [{ data: chat }, { data: people }, { data: messages }, { data: shares }] = await Promise.all([
    supabase.from("chats").select("*").eq("id", id).maybeSingle(),
    supabase.rpc("chat_people", { p_chat: id }),
    supabase.from("chat_messages").select("*").eq("chat_id", id).order("created_at", { ascending: false }).limit(200),
    supabase.rpc("chat_shared_plannings", { p_chat: id }),
  ]);
  if (!chat) return null;
  const everyone = people ?? [];
  const other = chat.is_group ? null : everyone.find((p) => p.user_id !== user.id) ?? null;
  return {
    chat,
    me: user.id,
    title: chat.is_group ? chat.name ?? "Grupp" : other?.name ?? "Tidigare vän",
    people: everyone,
    messages: (messages ?? []).reverse(),
    shares: shares ?? [],
  };
}

export async function getSharedWithMe(): Promise<SharedWithMe[]> {
  const { supabase } = await requireUser();
  const { data } = await supabase.rpc("shared_with_me");
  return data ?? [];
}

export async function getPlanningShares(type: PlanningType, id: string): Promise<PlanningShare[]> {
  const { supabase } = await requireUser();
  const { data } = await supabase.rpc("planning_shares", { p_type: type, p_id: id });
  return data ?? [];
}

export type SharedChild = { type: PlanningType; id: string; title: string; start_date: string; end_date?: string; start_time?: string | null; status: string };
export type SharedItem = {
  type: PlanningType;
  access: "owner" | "edit" | "view";
  owner_name: string;
  item: Record<string, unknown> & { id: string; title: string; updated_at: string; classes?: string[]; subject_name?: string | null; subject_color?: string | null };
  children: SharedChild[];
  parent: { type: PlanningType; id: string; title: string } | null;
};

export async function getSharedPlanning(type: PlanningType, id: string): Promise<SharedItem | null> {
  const { supabase } = await requireUser();
  const { data } = await supabase.rpc("get_planning", { p_type: type, p_id: id });
  return (data as unknown as SharedItem) ?? null;
}

/** Egna planeringar att välja bland när man delar i en grupp. */
export async function getOwnPlanningOptions() {
  const { supabase, user } = await requireUser();
  const [b, a, l] = await Promise.all([
    supabase.from("blocks").select("id, title, start_date").eq("user_id", user.id).order("start_date", { ascending: false }).limit(100),
    supabase.from("area_plans").select("id, title, start_date").eq("user_id", user.id).order("start_date", { ascending: false }).limit(200),
    supabase.from("lessons").select("id, title, lesson_date").eq("user_id", user.id).order("lesson_date", { ascending: false }).limit(200),
  ]);
  return {
    block: (b.data ?? []).map((x) => ({ id: x.id, title: x.title, date: x.start_date })),
    area: (a.data ?? []).map((x) => ({ id: x.id, title: x.title, date: x.start_date })),
    lesson: (l.data ?? []).map((x) => ({ id: x.id, title: x.title, date: x.lesson_date })),
  };
}
export type OwnPlanningOptions = Awaited<ReturnType<typeof getOwnPlanningOptions>>;
