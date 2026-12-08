import { Logo } from "@/components/logo";
import { ButtonLink } from "@/components/ui";

export const metadata = { title: "Inloggningen misslyckades" };

export default function AuthErrorPage() {
  return (
    <main className="grid min-h-screen place-items-center px-6">
      <div className="max-w-md text-center">
        <div className="mb-8 flex justify-center"><Logo /></div>
        <h1 className="text-2xl font-semibold">Inloggningen gick inte igenom</h1>
        <p className="mt-2 text-slate-500 dark:text-slate-400">
          Länken kan ha gått ut eller redan använts. Försök logga in igen – eller begär ett nytt bekräftelsemejl genom att registrera dig på nytt.
        </p>
        <ButtonLink href="/logga-in" className="mt-6">Till inloggningen</ButtonLink>
      </div>
    </main>
  );
}
