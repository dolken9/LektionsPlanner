import { getProfile } from "@/lib/data";
import { Card, PageHeader } from "@/components/ui";
import { SettingsForm } from "./settings-form";
import { Skola24Form } from "./skola24-form";
import { ThemeToggle } from "@/components/theme-toggle";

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
          <h2 className="mb-1 font-semibold">Schema från Skola24</h2>
          <p className="mb-4 text-sm text-slate-500 dark:text-slate-400">
            Välj kommun och skola och skriv din lärarkod, så visas ditt schema i veckovyn under Lektioner. Schemat
            hämtas från Skola24:s öppna webbschema och fungerar bara om kommunen visar lärarscheman där.
          </p>
          <Skola24Form
            host={profile?.skola24_host ?? ""}
            unitGuid={profile?.skola24_unit_guid ?? ""}
            unitName={profile?.skola24_unit_name ?? ""}
            signature={profile?.skola24_signature ?? ""}
            hasSchool={Boolean(profile?.school)}
          />
        </Card>
        <Card className="p-6">
          <h2 className="mb-1 font-semibold">Utseende</h2>
          <p className="mb-4 text-sm text-slate-500 dark:text-slate-400">
            Välj ljust eller mörkt tema, eller låt appen följa datorns inställning. Valet sparas på ditt konto.
          </p>
          <ThemeToggle persist showLabels className="w-full max-w-sm" />
        </Card>
        <Card className="p-6">
          <h2 className="mb-1 font-semibold">Konto</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Inloggad som <span className="font-medium text-slate-800 dark:text-slate-200">{user.email}</span> via{" "}
            {provider === "azure" ? "Microsoft" : "e-post och lösenord"}.
          </p>
        </Card>
      </div>
    </>
  );
}
