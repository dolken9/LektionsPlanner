import { BookOpenCheck, CalendarRange, Layers, LibraryBig } from "lucide-react";
import { Logo } from "@/components/logo";
import { ButtonLink } from "@/components/ui";

const features = [
  { icon: Layers, title: "Blockplanering", text: "Lägg upp läsårets stora linjer – block som sträcker sig över en eller flera terminer." },
  { icon: CalendarRange, title: "Områdesplanering", text: "Arbetsområden med tidsram, mål och bedömning. Fristående eller kopplade till ett block." },
  { icon: BookOpenCheck, title: "Lektioner", text: "Planera vecka för vecka. Varje lektion hänger ihop med sitt område och sitt ämne." },
  { icon: LibraryBig, title: "Skolverket inbyggt", text: "Centralt innehåll och betygskriterier hämtas direkt från Skolverket – klicka för att koppla." },
];

export default function Home() {
  return (
    <div className="min-h-screen bg-white dark:bg-slate-950">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
        <Logo />
        <div className="flex gap-2">
          <ButtonLink href="/logga-in" variant="ghost">Logga in</ButtonLink>
          <ButtonLink href="/registrera">Kom igång</ButtonLink>
        </div>
      </header>

      <section className="relative overflow-hidden">
        <div className="absolute inset-x-0 top-0 -z-10 h-[520px] bg-gradient-to-b from-indigo-50 dark:from-indigo-500/15 via-white dark:via-slate-950 to-white dark:to-slate-950" />
        <div className="mx-auto max-w-4xl px-6 pt-20 pb-16 text-center">
          <span className="inline-flex rounded-full bg-indigo-50 dark:bg-indigo-500/15 px-3 py-1 text-sm font-medium text-indigo-700 dark:text-indigo-300 ring-1 ring-inset ring-indigo-200 dark:ring-indigo-500/30">
            För grundskolan · F–3, 4–6 och 7–9
          </span>
          <h1 className="mt-6 text-4xl font-semibold tracking-tight text-slate-900 dark:text-slate-100 sm:text-6xl">
            Planera undervisningen med <span className="text-indigo-600 dark:text-indigo-400">överblick</span>
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-lg text-slate-600 dark:text-slate-400">
            LektionsPlanner samlar block, områdesplaneringar och lektioner på ett ställe – med kursplaner och
            betygskriterier från Skolverket precis där du behöver dem.
          </p>
          <div className="mt-10 flex justify-center gap-3">
            <ButtonLink href="/registrera" size="lg">Skapa konto gratis</ButtonLink>
            <ButtonLink href="/logga-in" size="lg" variant="secondary">Logga in</ButtonLink>
          </div>
        </div>
      </section>

      <section className="mx-auto grid max-w-6xl gap-4 px-6 pb-24 sm:grid-cols-2 lg:grid-cols-4">
        {features.map(({ icon: Icon, title, text }) => (
          <div key={title} className="rounded-2xl border border-slate-200 dark:border-slate-800 p-6">
            <div className="mb-4 inline-flex rounded-xl bg-indigo-50 dark:bg-indigo-500/15 p-2.5 text-indigo-600 dark:text-indigo-400">
              <Icon className="size-5" />
            </div>
            <h3 className="font-semibold">{title}</h3>
            <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">{text}</p>
          </div>
        ))}
      </section>

      <footer className="border-t border-slate-100 dark:border-slate-800 py-8 text-center text-sm text-slate-500 dark:text-slate-400">
        Kursplaner och betygskriterier hämtas från Skolverkets öppna API.
      </footer>
    </div>
  );
}
