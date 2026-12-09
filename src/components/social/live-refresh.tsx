"use client";

import { useEffect, useId, useMemo } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

/** Hämtar om sidan när ett nytt chattmeddelande kommer (t.ex. för att uppdatera chattlistan). */
export function LiveRefresh() {
  const supabase = useMemo(() => createClient(), []);
  const router = useRouter();
  const uid = useId();
  useEffect(() => {
    let active = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const channel = supabase.channel(`lista${uid}`);
    (async () => {
      const { data } = await supabase.auth.getSession();
      if (!data.session || !active) return;
      await supabase.realtime.setAuth(data.session.access_token);
      channel
        .on("postgres_changes", { event: "INSERT", schema: "public", table: "chat_messages" }, () => {
          clearTimeout(timer);
          timer = setTimeout(() => router.refresh(), 400);
        })
        .subscribe();
    })();
    return () => {
      active = false;
      clearTimeout(timer);
      void supabase.removeChannel(channel);
    };
  }, [supabase, router, uid]);
  return null;
}
