import { getProfile, getSubjects } from "@/lib/data";
import { OnboardingForm } from "./onboarding-form";

export const metadata = { title: "Kom igång" };

export default async function OnboardingPage() {
  const [{ profile, user }, subjects] = await Promise.all([getProfile(), getSubjects()]);
  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-8">
        <p className="text-sm font-medium text-indigo-600 dark:text-indigo-400">Välkommen!</p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight">Berätta vad du undervisar i</h1>
        <p className="mt-2 text-slate-500 dark:text-slate-400">
          Då kan vi visa rätt kursplaner och betygskriterier från Skolverket när du planerar. Du kan ändra detta när som helst.
        </p>
      </div>
      <OnboardingForm
        defaultName={profile?.full_name ?? (user.user_metadata?.full_name as string) ?? ""}
        defaultSchool={profile?.school ?? ""}
        defaultSpans={profile?.grade_spans?.length ? profile.grade_spans : ["7-9"]}
        existing={subjects.map((s) => `${s.skolverket_code}|${s.grade_span}`)}
      />
    </div>
  );
}
