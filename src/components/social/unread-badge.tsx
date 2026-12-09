"use client";

import { useEffect, useId, useMemo, useState } from "react";
import { usePathname } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

/** Antal olästa chattmeddelanden i menyn. Uppdateras live och när man byter sida. */
export function UnreadBadge() {
  const supabase = useMemo(() => createClient(), []);
  const pathname = usePathname();
  const [count, setCount] = useState(0);
  const uid = useId();

  useEffect(() => {
    let active = true;
    const refresh = () =>
      supabase.rpc("unread_count").then(({ data }) => {
        if (active && typeof data === "number") setCount(data);
      });
    // Vänta lite så att chattsidan hinner markera sig som läst.
    const t = setTimeout(refresh, 600);
    return () => {
      active = false;
      clearTimeout(t);
    };
  }, [supabase, pathname]);

  useEffect(() => {
    let active = true;
    const channel = supabase.channel(`olasta${uid}`);
    (async () => {
      const { data } = await supabase.auth.getSession();
      if (!data.session || !active) return;
      await supabase.realtime.setAuth(data.session.access_token);
      const me = data.session.user.id;
      channel
        .on("postgres_changes", { event: "INSERT", schema: "public", table: "chat_messages" }, (payload) => {
          const msg = payload.new as { chat_id: string; sender_id: string | null };
          if (msg.sender_id === me) return;
          // Den som har chatten öppen läser meddelandet direkt.
          const open = window.location.pathname.includes(msg.chat_id);
          if (!open) setCount((c) => c + 1);
        })
        .subscribe();
    })();
    return () => {
      active = false;
      void supabase.removeChannel(channel);
    };
  }, [supabase, uid]);

  if (!count) return null;
  return (
    <span className="ml-auto rounded-full bg-accent-600 px-1.5 py-0.5 text-[11px] font-semibold leading-none text-white" aria-label={`${count} olästa`}>
      {count > 99 ? "99+" : count}
    </span>
  );
}
