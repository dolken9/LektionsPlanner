import { Sidebar } from "@/components/sidebar";
import { requireUser } from "@/lib/supabase/server";
import { ThemeSync } from "@/components/theme-toggle";
import { isTheme } from "@/lib/theme/shared";

export default async function AppLayout({ children }: LayoutProps<"/">) {
  const { supabase, user } = await requireUser();
  const { data: profile } = await supabase.from("profiles").select("full_name").maybeSingle();
  // Hämtas separat så att sidan fungerar även om kolumnen saknas (migreringen ej körd).
  const { data: themeRow } = await supabase.from("profiles").select("theme").maybeSingle();
  const savedTheme = isTheme(themeRow?.theme) ? themeRow.theme : null;
  const name = profile?.full_name || (user.user_metadata?.full_name as string) || user.email || "Lärare";

  return (
    <div className="min-h-screen">
      <ThemeSync saved={savedTheme} />
      <Sidebar name={name} email={user.email ?? ""} />
      <div className="lg:pl-64">
        <main className="mx-auto max-w-6xl px-4 py-8 sm:px-8 lg:py-10">{children}</main>
      </div>
    </div>
  );
}
