import Link from "next/link";
import { MessagesSquare, UsersRound } from "lucide-react";
import type { ChatSummary } from "@/lib/social";
import { initials } from "@/lib/social-shared";
import { cn } from "@/components/ui";

const timeFmt = new Intl.DateTimeFormat("sv-SE", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Stockholm" });
const dateFmt = new Intl.DateTimeFormat("sv-SE", { day: "numeric", month: "short", timeZone: "Europe/Stockholm" });

function when(iso: string) {
  const d = new Date(iso);
  return Date.now() - d.getTime() < 20 * 3600 * 1000 ? timeFmt.format(d) : dateFmt.format(d);
}

export function chatHref(c: Pick<ChatSummary, "id" | "is_group">) {
  return c.is_group ? `/grupper/${c.id}` : `/chatt/${c.id}`;
}

export function ChatList({ chats, activeId }: { chats: ChatSummary[]; activeId?: string }) {
  if (!chats.length) {
    return (
      <div className="flex flex-col items-center px-6 py-12 text-center text-sm text-slate-500 dark:text-slate-400">
        <MessagesSquare className="mb-2 size-6 text-slate-300 dark:text-slate-600" />
        Inga chattar än. Öppna en chatt från Vänner eller skapa en grupp.
      </div>
    );
  }
  return (
    <ul className="divide-y divide-slate-100 dark:divide-slate-800">
      {chats.map((c) => (
        <li key={c.id}>
          <Link
            href={chatHref(c)}
            className={cn(
              "flex items-center gap-3 px-4 py-3 transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/40",
              activeId === c.id && "bg-indigo-50/70 dark:bg-indigo-500/10",
            )}
          >
            <span
              className={cn(
                "grid size-10 shrink-0 place-items-center rounded-full text-sm font-semibold",
                c.is_group ? "bg-violet-100 text-violet-700 dark:bg-violet-500/20 dark:text-violet-300" : "bg-indigo-100 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300",
              )}
            >
              {c.is_group ? <UsersRound className="size-4.5" /> : initials(c.title)}
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex items-baseline justify-between gap-2">
                <span className={cn("truncate text-sm", c.unread ? "font-semibold text-slate-900 dark:text-slate-100" : "font-medium")}>{c.title}</span>
                {c.last_message && <span className="shrink-0 text-[11px] text-slate-400 dark:text-slate-500">{when(c.last_message_at)}</span>}
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className={cn("truncate text-xs", c.unread ? "text-slate-700 dark:text-slate-300" : "text-slate-500 dark:text-slate-400")}>
                  {c.last_message ? `${c.is_group || c.last_sender === "Du" ? `${c.last_sender}: ` : ""}${c.last_message}` : c.is_group ? `${c.member_count} medlemmar` : "Ingen chatt än"}
                </span>
                {c.unread > 0 && (
                  <span className="shrink-0 rounded-full bg-indigo-600 px-1.5 py-0.5 text-[10px] font-semibold leading-none text-white">{c.unread}</span>
                )}
              </div>
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}
