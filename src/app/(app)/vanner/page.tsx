import { Check, MessageCircle, UserPlus, Users, X } from "lucide-react";
import { getFriends } from "@/lib/social";
import { initials } from "@/lib/social-shared";
import { openDirectChat, removeFriendship, respondFriendRequest } from "../social-actions";
import { Badge, Button, Card, CardHeader, EmptyState, PageHeader } from "@/components/ui";
import { ActionButton } from "@/components/action-buttons";
import { AddFriendForm } from "./add-friend-form";

export const metadata = { title: "Vänner" };

function Avatar({ name }: { name: string }) {
  return (
    <span className="grid size-9 shrink-0 place-items-center rounded-full bg-gradient-to-br from-indigo-100 to-violet-100 text-sm font-semibold text-indigo-700 dark:from-indigo-500/20 dark:to-violet-500/20 dark:text-indigo-300">
      {initials(name)}
    </span>
  );
}

export default async function FriendsPage() {
  const all = await getFriends();
  const friends = all.filter((f) => f.status === "accepted");
  const incoming = all.filter((f) => f.status === "pending" && f.incoming);
  const outgoing = all.filter((f) => f.status === "pending" && !f.incoming);

  return (
    <>
      <PageHeader title="Vänner" description="Lägg till kollegor med deras e-postadress för att chatta, skapa grupper och planera tillsammans." />

      <div className="grid gap-6 lg:grid-cols-5">
        <div className="space-y-6 lg:col-span-3">
          {incoming.length > 0 && (
            <Card>
              <CardHeader title="Vänförfrågningar" description="Kollegor som vill bli vänner med dig" />
              <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                {incoming.map((f) => (
                  <li key={f.friendship_id} className="flex flex-wrap items-center gap-3 px-5 py-3">
                    <Avatar name={f.name} />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-medium">{f.name}</div>
                      <div className="truncate text-xs text-slate-500 dark:text-slate-400">{f.email}</div>
                    </div>
                    <ActionButton variant="primary" action={respondFriendRequest.bind(null, f.friendship_id, true)}>
                      <Check className="size-4" /> Godkänn
                    </ActionButton>
                    <ActionButton variant="ghost" action={respondFriendRequest.bind(null, f.friendship_id, false)}>
                      Avböj
                    </ActionButton>
                  </li>
                ))}
              </ul>
            </Card>
          )}

          <Card>
            <CardHeader title="Mina vänner" description={friends.length ? `${friends.length} st` : undefined} />
            {friends.length === 0 ? (
              <div className="p-5">
                <EmptyState icon={<Users className="size-5" />} title="Inga vänner än" description="Lägg till en kollega med e-postadressen som hen loggar in med." />
              </div>
            ) : (
              <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                {friends.map((f) => (
                  <li key={f.friendship_id} className="flex flex-wrap items-center gap-3 px-5 py-3">
                    <Avatar name={f.name} />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-medium">{f.name}</div>
                      <div className="truncate text-xs text-slate-500 dark:text-slate-400">{f.email}</div>
                    </div>
                    <form action={openDirectChat.bind(null, f.user_id)}>
                      <Button type="submit" variant="secondary" size="sm"><MessageCircle className="size-4" /> Chatta</Button>
                    </form>
                    <ActionButton variant="ghost" action={removeFriendship.bind(null, f.friendship_id)}>
                      <X className="size-4" /> Ta bort
                    </ActionButton>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>

        <div className="space-y-6 lg:col-span-2">
          <Card>
            <CardHeader title="Lägg till vän" description="Kollegan behöver ha ett konto i Lektionsplaneraren." />
            <div className="p-5"><AddFriendForm /></div>
          </Card>
          {outgoing.length > 0 && (
            <Card>
              <CardHeader title="Skickade förfrågningar" />
              <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                {outgoing.map((f) => (
                  <li key={f.friendship_id} className="flex items-center gap-3 px-5 py-3">
                    <UserPlus className="size-4 shrink-0 text-slate-400" />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm">{f.name}</div>
                      <div className="truncate text-xs text-slate-500 dark:text-slate-400">{f.email}</div>
                    </div>
                    <Badge>Väntar</Badge>
                    <ActionButton variant="ghost" action={removeFriendship.bind(null, f.friendship_id)}>Ångra</ActionButton>
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </div>
      </div>
    </>
  );
}
