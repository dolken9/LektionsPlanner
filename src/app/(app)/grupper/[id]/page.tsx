import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Crown, LogOut, UserMinus, UserPlus } from "lucide-react";
import { getChat, getFriends, getOwnPlanningOptions } from "@/lib/social";
import { initials } from "@/lib/social-shared";
import { addGroupMembers, leaveGroup, removeGroupMember } from "../../social-actions";
import { Button, Card, CardHeader, PageHeader } from "@/components/ui";
import { ActionButton } from "@/components/action-buttons";
import { ChatRoom } from "@/components/social/chat-room";
import { SharedList } from "@/components/social/shared-list";
import { ShareInChatForm } from "@/components/social/share-in-chat-form";
import { EditGroupForm, FriendPicker } from "../group-forms";

export const metadata = { title: "Grupp" };

export default async function GroupPage({ params }: PageProps<"/grupper/[id]">) {
  const { id } = await params;
  const [data, friends, options] = await Promise.all([getChat(id), getFriends(), getOwnPlanningOptions()]);
  if (!data) notFound();
  if (!data.chat.is_group) redirect(`/chatt/${id}`);
  const meRow = data.people.find((p) => p.user_id === data.me);
  const isOwner = meRow?.role === "owner";
  const memberIds = new Set(data.people.map((p) => p.user_id));
  const invitable = friends.filter((f) => f.status === "accepted" && !memberIds.has(f.user_id));

  return (
    <>
      <PageHeader
        breadcrumb={<Link href="/grupper" className="hover:text-slate-700 dark:hover:text-slate-300">← Grupper</Link>}
        title={data.title}
        description={data.chat.description ?? `${data.people.length} medlemmar`}
        actions={<EditGroupForm chatId={id} name={data.chat.name ?? ""} description={data.chat.description} />}
      />
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          <Card>
            <CardHeader title="Gruppchatt" />
            <ChatRoom
              key={id}
              chatId={id}
              me={data.me}
              people={data.people}
              initialMessages={data.messages}
              isGroup
              className="h-[calc(100vh-18rem)] min-h-96"
            />
          </Card>
        </div>
        <div className="space-y-6 lg:col-span-5">
          <Card>
            <CardHeader title="Samplanering" description="Planeringar som delas i gruppen" />
            <SharedList shares={data.shares} me={data.me} />
            <div className="border-t border-slate-100 p-4 dark:border-slate-800">
              <ShareInChatForm chatId={id} options={options} />
            </div>
          </Card>
          <Card>
            <CardHeader title="Medlemmar" description={`${data.people.length} st`} />
            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              {data.people.map((p) => (
                <li key={p.user_id} className="flex items-center gap-3 px-5 py-2.5">
                  <span className="grid size-8 shrink-0 place-items-center rounded-full bg-violet-100 text-xs font-semibold text-violet-700 dark:bg-violet-500/20 dark:text-violet-300">
                    {initials(p.name)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 truncate text-sm font-medium">
                      {p.name}
                      {p.user_id === data.me && <span className="text-xs font-normal text-slate-400">(du)</span>}
                      {p.role === "owner" && <Crown className="size-3.5 text-amber-500" aria-label="Ägare" />}
                    </div>
                    <div className="truncate text-xs text-slate-500 dark:text-slate-400">{p.email}</div>
                  </div>
                  {isOwner && p.user_id !== data.me && (
                    <ActionButton variant="ghost" action={removeGroupMember.bind(null, id, p.user_id)}>
                      <UserMinus className="size-4" />
                      <span className="sr-only">Ta bort ur gruppen</span>
                    </ActionButton>
                  )}
                </li>
              ))}
            </ul>
            <div className="space-y-3 border-t border-slate-100 p-4 dark:border-slate-800">
              {invitable.length > 0 ? (
                <form action={addGroupMembers.bind(null, id)} className="space-y-3">
                  <div className="text-sm font-medium text-slate-700 dark:text-slate-300">Bjud in vänner</div>
                  <FriendPicker friends={invitable} />
                  <Button type="submit" size="sm" variant="secondary"><UserPlus className="size-4" /> Lägg till</Button>
                </form>
              ) : (
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Alla dina vänner är med. <Link href="/vanner" className="text-indigo-600 hover:underline dark:text-indigo-400">Lägg till fler vänner</Link>.
                </p>
              )}
            </div>
          </Card>
          <div className="flex justify-end">
            <ActionButton variant="ghost" action={leaveGroup.bind(null, id)}>
              <LogOut className="size-4" /> Lämna gruppen
            </ActionButton>
          </div>
        </div>
      </div>
    </>
  );
}
