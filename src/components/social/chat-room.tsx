"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { SendHorizontal } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { Tables } from "@/lib/database.types";
import { cn } from "@/components/ui";
import { initials } from "@/lib/social-shared";

type Message = Tables<"chat_messages"> & { pending?: boolean; failed?: boolean };
type Person = { user_id: string; name: string };

const dayFmt = new Intl.DateTimeFormat("sv-SE", { weekday: "long", day: "numeric", month: "long" });
const timeFmt = new Intl.DateTimeFormat("sv-SE", { hour: "2-digit", minute: "2-digit" });

function dayLabel(iso: string) {
  const d = new Date(iso);
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);
  if (d.toDateString() === today.toDateString()) return "Idag";
  if (d.toDateString() === yesterday.toDateString()) return "Igår";
  return dayFmt.format(d);
}

/** Livechatt: meddelanden kommer in direkt via Supabase Realtime. */
export function ChatRoom({
  chatId,
  me,
  people,
  initialMessages,
  isGroup,
  className,
}: {
  chatId: string;
  me: string;
  people: Person[];
  initialMessages: Message[];
  isGroup: boolean;
  className?: string;
}) {
  const supabase = useMemo(() => createClient(), []);
  const router = useRouter();
  const [messages, setMessages] = useState<Message[]>(initialMessages);
  const [text, setText] = useState("");
  const [live, setLive] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);
  const names = useMemo(() => new Map(people.map((p) => [p.user_id, p.name])), [people]);
  const namesRef = useRef(names);
  useEffect(() => {
    namesRef.current = names;
  }, [names]);

  // Markera chatten som läst nu och när nya meddelanden kommer.
  const markRead = useRef(() => {
    void supabase.from("chat_members").update({ last_read_at: new Date().toISOString() }).eq("chat_id", chatId).eq("user_id", me);
  });

  useEffect(() => {
    markRead.current();
    let active = true;
    const channel = supabase.channel(`chatt:${chatId}`);
    (async () => {
      const { data } = await supabase.auth.getSession();
      if (data.session) await supabase.realtime.setAuth(data.session.access_token);
      if (!active) return;
      channel
        .on("postgres_changes", { event: "INSERT", schema: "public", table: "chat_messages", filter: `chat_id=eq.${chatId}` }, (payload) => {
          const msg = payload.new as Message;
          setMessages((prev) => (prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]));
          if (msg.sender_id !== me) markRead.current();
          // Ny medlem som vi inte har namnet på: hämta om sidan.
          if (msg.sender_id && !namesRef.current.has(msg.sender_id)) router.refresh();
        })
        .subscribe((status) => setLive(status === "SUBSCRIBED"));
    })();
    return () => {
      active = false;
      void supabase.removeChannel(channel);
    };
  }, [supabase, chatId, me, router]);

  useEffect(() => {
    const el = listRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages.length]);

  async function send(e?: React.FormEvent) {
    e?.preventDefault();
    const body = text.trim();
    if (!body) return;
    setText("");
    const id = crypto.randomUUID();
    const optimistic: Message = { id, chat_id: chatId, sender_id: me, body: body.slice(0, 4000), created_at: new Date().toISOString(), pending: true };
    setMessages((prev) => [...prev, optimistic]);
    const { error } = await supabase.from("chat_messages").insert({ id, chat_id: chatId, body: optimistic.body });
    setMessages((prev) => prev.map((m) => (m.id === id ? { ...m, pending: false, failed: !!error } : m)));
  }

  return (
    <div className={cn("flex min-h-0 flex-col", className)}>
      <div ref={listRef} className="min-h-0 flex-1 space-y-1 overflow-y-auto px-4 py-4 sm:px-5">
        {messages.length === 0 && (
          <p className="py-10 text-center text-sm text-slate-500 dark:text-slate-400">Inga meddelanden än. Säg hej!</p>
        )}
        {messages.map((m, i) => {
          const prev = messages[i - 1];
          const mine = m.sender_id === me;
          const newDay = !prev || new Date(prev.created_at).toDateString() !== new Date(m.created_at).toDateString();
          const showName = isGroup && !mine && (newDay || prev?.sender_id !== m.sender_id);
          const name = (m.sender_id && names.get(m.sender_id)) || "Tidigare medlem";
          return (
            <div key={m.id}>
              {newDay && (
                <div className="my-3 text-center text-xs font-medium text-slate-400 first-letter:uppercase dark:text-slate-500">{dayLabel(m.created_at)}</div>
              )}
              <div className={cn("flex items-end gap-2", mine ? "justify-end" : "justify-start", showName && "mt-3")}>
                {isGroup && !mine && (
                  <span className={cn("grid size-7 shrink-0 place-items-center rounded-full bg-violet-100 text-[11px] font-semibold text-violet-700 dark:bg-violet-500/20 dark:text-violet-300", !showName && "invisible")}>
                    {initials(name)}
                  </span>
                )}
                <div className={cn("max-w-[80%]", mine && "text-right")}>
                  {showName && <div className="mb-0.5 px-1 text-xs text-slate-500 dark:text-slate-400">{name}</div>}
                  <div
                    className={cn(
                      "inline-block whitespace-pre-wrap break-words rounded-2xl px-3.5 py-2 text-left text-sm",
                      mine ? "bg-indigo-600 text-white" : "bg-slate-100 text-slate-900 dark:bg-slate-800 dark:text-slate-100",
                      m.pending && "opacity-60",
                      m.failed && "bg-rose-600",
                    )}
                    title={timeFmt.format(new Date(m.created_at))}
                  >
                    {m.body}
                  </div>
                  <div className="px-1 text-[11px] text-slate-400 dark:text-slate-500">
                    {m.failed ? "Kunde inte skickas" : timeFmt.format(new Date(m.created_at))}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
      <form onSubmit={send} className="flex items-end gap-2 border-t border-slate-100 p-3 dark:border-slate-800">
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault();
              void send();
            }
          }}
          rows={1}
          maxLength={4000}
          placeholder="Skriv ett meddelande…"
          aria-label="Meddelande"
          className="block max-h-40 min-h-10 w-full resize-none rounded-lg border-0 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm ring-1 ring-inset ring-slate-300 placeholder:text-slate-400 focus:ring-2 focus:ring-inset focus:ring-indigo-500 dark:bg-slate-950/40 dark:text-slate-100 dark:ring-slate-700"
        />
        <button
          type="submit"
          disabled={!text.trim()}
          className="grid size-10 shrink-0 place-items-center rounded-lg bg-indigo-600 text-white shadow-sm hover:bg-indigo-500 disabled:opacity-50"
          aria-label="Skicka"
        >
          <SendHorizontal className="size-4" />
        </button>
      </form>
      <div className="flex items-center gap-1.5 px-4 pb-2 text-[11px] text-slate-400 dark:text-slate-500">
        <span className={cn("size-1.5 rounded-full", live ? "bg-emerald-500" : "bg-slate-300 dark:bg-slate-600")} />
        {live ? "Live" : "Ansluter…"}
      </div>
    </div>
  );
}
