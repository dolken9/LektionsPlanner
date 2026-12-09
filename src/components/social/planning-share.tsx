import { getChats, getFriends, getPlanningShares } from "@/lib/social";
import type { PlanningType } from "@/lib/social-shared";
import { ShareButton } from "./share-button";

/** Dela-knappen på en egen planering, med grupper, vänner och befintliga delningar. */
export async function PlanningShare({ type, id }: { type: PlanningType; id: string }) {
  const [chats, friends, shares] = await Promise.all([getChats(), getFriends(), getPlanningShares(type, id)]);
  const withChat = new Set(chats.filter((c) => !c.is_group).map((c) => c.other_user_id));
  const options = [
    ...chats.map((c) => ({ id: c.id, title: c.title, is_group: c.is_group })),
    ...friends
      .filter((f) => f.status === "accepted" && !withChat.has(f.user_id))
      .map((f) => ({ id: `friend:${f.user_id}`, title: f.name, is_group: false })),
  ];
  return <ShareButton type={type} id={id} chats={options} shares={shares} />;
}
