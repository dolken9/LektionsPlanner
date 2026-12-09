import { requireUser } from "@/lib/supabase/server";

/** Utskriftssidorna visas utan sidomeny. */
export default async function PrintLayout({ children }: LayoutProps<"/utskrift">) {
  await requireUser();
  return children;
}
