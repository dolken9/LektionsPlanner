"use server";

import { cookies } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { THEME_COOKIE, isTheme } from "@/lib/theme/shared";

/** Sparar valt tema på den inloggade användarens profil (och i cookien). */
export async function saveTheme(theme: string) {
  if (!isTheme(theme)) return;
  const cookieStore = await cookies();
  cookieStore.set(THEME_COOKIE, theme, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });

  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) return;
  await supabase.from("profiles").update({ theme }).eq("id", data.user.id);
}
