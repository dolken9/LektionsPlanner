import Link from "next/link";
import { MicrosoftButton, Divider } from "../microsoft-button";
import { MICROSOFT_LOGIN_ENABLED } from "@/lib/constants";
import { LoginForm } from "./login-form";

export const metadata = { title: "Logga in" };

export default function LoginPage() {
  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight">Välkommen tillbaka</h1>
      <p className="mt-1 text-slate-500 dark:text-slate-400">Logga in för att fortsätta planera.</p>
      <div className="mt-8">
        {MICROSOFT_LOGIN_ENABLED && (
          <>
            <MicrosoftButton />
            <Divider />
          </>
        )}
        <LoginForm />
      </div>
      <p className="mt-8 text-sm text-slate-500 dark:text-slate-400">
        Inget konto?{" "}
        <Link href="/registrera" className="font-medium text-indigo-600 dark:text-indigo-400 hover:text-indigo-500 dark:hover:text-indigo-400">
          Skapa ett gratis
        </Link>
      </p>
    </>
  );
}
