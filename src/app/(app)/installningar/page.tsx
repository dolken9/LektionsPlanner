import { getProfile } from "@/lib/data";
import { Card, PageHeader } from "@/components/ui";
import { SettingsForm } from "./settings-form";

export const metadata = { title: "Inställningar" };

export default async function SettingsPage() {
  const { profile, user } = await getProfile();
  const provider = (user.app_metadata?.provider as string) ?? "email";
  return (
    <>
      <PageHeader title="Inställningar" />
      <div className="grid max-w-3xl gap-6">
        <Card className="p-6">
          <h2 className="mb-4 font-semibold">Profil</h2>
          <SettingsForm fullName={profile?.full_name ?? ""} school={profile?.school ?? ""} spans={profile?.grade_spans ?? []} />
        </Card>
        <Card className="p-6">
          <h2 className="mb-1 font-semibold">Konto</h2>
          <p className="text-sm text-slate-500">
            Inloggad som <span className="font-medium text-slate-800">{user.email}</span> via{" "}
            {provider === "azure" ? "Microsoft" : "e-post och lösenord"}.
          </p>
        </Card>
      </div>
    </>
  );
}
