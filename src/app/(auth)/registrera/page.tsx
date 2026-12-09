import Link from "next/link";
import { MicrosoftButton, Divider } from "../microsoft-button";
import { MICROSOFT_LOGIN_ENABLED } from "@/lib/constants";
import { SignUpForm } from "./signup-form";

export const metadata = { title: "Skapa konto" };

export default function SignUpPage() {
  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight">Skapa ditt konto</h1>
      <p className="mt-1 text-slate-500 dark:text-slate-400">Kom igång på en minut. Dina planeringar är bara dina.</p>
      <div className="mt-8">
        {MICROSOFT_LOGIN_ENABLED && (
          <>
            <MicrosoftButton label="Skapa konto med Microsoft" />
            <Divider />
          </>
        )}
        <SignUpForm />
      </div>
      <p className="mt-8 text-sm text-slate-500 dark:text-slate-400">
        Har du redan ett konto?{" "}
        <Link href="/logga-in" className="font-medium text-accent-600 dark:text-accent-400 hover:text-accent-500 dark:hover:text-accent-400">
          Logga in
        </Link>
      </p>
    </>
  );
}
