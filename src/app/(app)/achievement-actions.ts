"use server";

import { requireUser } from "@/lib/supabase/server";

/** Markerar lärarens nya utmärkelser som sedda, så att gratulationen inte visas igen. */
export async function dismissAchievements() {
  const { supabase } = await requireUser();
  await supabase.rpc("mark_achievements_seen");
}
