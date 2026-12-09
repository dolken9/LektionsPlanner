import Link from "next/link";
import { UsersRound } from "lucide-react";
import { getChats, getFriends } from "@/lib/social";
import { Card, CardHeader, EmptyState, PageHeader } from "@/components/ui";
import { CreateGroupForm } from "./group-forms";

export const metadata = { title: "Grupper" };

export default async function GroupsPage() {
  const [chats, friends] = await Promise.all([getChats(), getFriends()]);
  const groups = chats.filter((c) => c.is_group);
  const accepted = friends.filter((f) => f.status === "accepted");

  return (
    <>
      <PageHeader title="Grupper" description="Chatta i grupp och dela planeringar som ni planerar tillsammans." />
      <div className="grid gap-6 lg:grid-cols-5">
        <div className="lg:col-span-3">
          {groups.length === 0 ? (
            <EmptyState icon={<UsersRound className="size-5" />} title="Inga grupper än" description="Skapa en grupp med kollegor, t.ex. ett arbetslag eller ämneslag." />
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              {groups.map((g) => (
                <Link key={g.id} href={`/grupper/${g.id}`} className="group">
                  <Card className="h-full p-5 transition group-hover:ring-2 group-hover:ring-indigo-300 dark:group-hover:ring-indigo-500/50">
                    <div className="flex items-start gap-3">
                      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-violet-100 text-violet-700 dark:bg-violet-500/20 dark:text-violet-300">
                        <UsersRound className="size-5" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <h3 className="truncate font-semibold text-slate-900 dark:text-slate-100">{g.title}</h3>
                          {g.unread > 0 && <span className="rounded-full bg-indigo-600 px-1.5 py-0.5 text-[10px] font-semibold leading-none text-white">{g.unread}</span>}
                        </div>
                        <p className="text-xs text-slate-500 dark:text-slate-400">{g.member_count} medlemmar</p>
                        {g.description && <p className="mt-2 line-clamp-2 text-sm text-slate-600 dark:text-slate-400">{g.description}</p>}
                        {g.last_message && (
                          <p className="mt-2 truncate text-xs text-slate-500 dark:text-slate-400">{g.last_sender}: {g.last_message}</p>
                        )}
                      </div>
                    </div>
                  </Card>
                </Link>
              ))}
            </div>
          )}
        </div>
        <div className="lg:col-span-2">
          <Card id="ny">
            <CardHeader title="Ny grupp" description="Du kan bjuda in vänner nu eller senare." />
            <div className="p-5"><CreateGroupForm friends={accepted} /></div>
          </Card>
        </div>
      </div>
    </>
  );
}
