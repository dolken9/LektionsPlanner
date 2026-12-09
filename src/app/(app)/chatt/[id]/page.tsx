import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getChat, getChats, getOwnPlanningOptions } from "@/lib/social";
import { Card, CardHeader, PageHeader } from "@/components/ui";
import { ChatList } from "@/components/social/chat-list";
import { ChatRoom } from "@/components/social/chat-room";
import { SharedList } from "@/components/social/shared-list";
import { ShareInChatForm } from "@/components/social/share-in-chat-form";

export const metadata = { title: "Chatt" };

export default async function ChatPage({ params }: PageProps<"/chatt/[id]">) {
  const { id } = await params;
  const [data, chats, options] = await Promise.all([getChat(id), getChats(), getOwnPlanningOptions()]);
  if (!data) notFound();
  if (data.chat.is_group) redirect(`/grupper/${id}`);
  const other = data.people.find((p) => p.user_id !== data.me);

  return (
    <>
      <PageHeader
        breadcrumb={<Link href="/chatt" className="hover:text-slate-700 dark:hover:text-slate-300">← Chatt</Link>}
        title={data.title}
        description={other?.email}
      />
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="hidden overflow-hidden lg:col-span-4 lg:block xl:col-span-3">
          <ChatList chats={chats} activeId={id} />
        </Card>
        <Card className="lg:col-span-8 xl:col-span-6">
          <ChatRoom
            key={id}
            chatId={id}
            me={data.me}
            people={data.people}
            initialMessages={data.messages}
            isGroup={false}
            className="h-[calc(100vh-16rem)] min-h-96"
          />
        </Card>
        <div className="space-y-6 lg:col-span-12 xl:col-span-3">
          <Card>
            <CardHeader title="Delat mellan er" description="Planeringar ni kan se och planera tillsammans" />
            <SharedList shares={data.shares} me={data.me} />
            <div className="border-t border-slate-100 p-4 dark:border-slate-800">
              <ShareInChatForm chatId={id} options={options} />
            </div>
          </Card>
        </div>
      </div>
    </>
  );
}
