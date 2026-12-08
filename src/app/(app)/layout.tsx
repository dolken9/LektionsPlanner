import { Sidebar } from "@/components/sidebar";
import { requireUser } from "@/lib/supabase/server";

export default async function AppLayout({ children }: LayoutProps<"/">) {
  const { supabase, user } = await requireUser();
  const { data: profile } = await supabase.from("profiles").select("full_name").maybeSingle();
  const name = profile?.full_name || (user.user_metadata?.full_name as string) || user.email || "Lärare";

  return (
    <div className="min-h-screen">
      <Sidebar name={name} email={user.email ?? ""} />
      <div className="lg:pl-64">
        <main className="mx-auto max-w-6xl px-4 py-8 sm:px-8 lg:py-10">{children}</main>
      </div>
    </div>
  );
}
