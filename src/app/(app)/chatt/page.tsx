import { UserPlus, UsersRound } from "lucide-react";
import { getChats } from "@/lib/social";
import { ButtonLink, Card, PageHeader } from "@/components/ui";
import { ChatList } from "@/components/social/chat-list";
import { LiveRefresh } from "@/components/social/live-refresh";

export const metadata = { title: "Chatt" };

export default async function ChatsPage() {
  const chats = await getChats();
  return (
    <>
      <LiveRefresh />
      <PageHeader
        title="Chatt"
        description="Chatta med kollegor du är vän med, en och en eller i grupper."
        actions={
          <>
            <ButtonLink href="/vanner" variant="secondary"><UserPlus className="size-4" /> Vänner</ButtonLink>
            <ButtonLink href="/grupper#ny"><UsersRound className="size-4" /> Ny grupp</ButtonLink>
          </>
        }
      />
      <Card className="overflow-hidden">
        <ChatList chats={chats} />
      </Card>
    </>
  );
}
