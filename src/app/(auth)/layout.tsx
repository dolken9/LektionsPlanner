import { Logo } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <main className="flex flex-col px-6 py-8 sm:px-12">
        <div className="flex items-center justify-between gap-4">
          <Logo />
          <ThemeToggle />
        </div>
        <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-12">{children}</div>
      </main>
      <aside className="relative hidden overflow-hidden bg-gradient-to-br from-indigo-600 via-indigo-700 to-violet-800 dark:from-indigo-800 dark:via-indigo-900 dark:to-violet-950 lg:block">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,rgba(255,255,255,0.18),transparent_45%)]" />
        <div className="relative flex h-full flex-col justify-end p-14 text-white">
          <div className="mb-10 space-y-3">
            {[
              ["Block", "Läsårets stora linjer – över flera terminer", "w-full"],
              ["Områdesplanering", "Arbetsområden med mål och bedömning", "w-4/5"],
              ["Lektioner", "Vecka för vecka, kopplat till kursplanen", "w-3/5"],
            ].map(([t, d, w]) => (
              <div key={t} className={`${w} rounded-xl bg-white/10 px-5 py-4 ring-1 ring-white/20 backdrop-blur`}>
                <div className="font-semibold">{t}</div>
                <div className="text-sm text-indigo-100">{d}</div>
              </div>
            ))}
          </div>
          <p className="max-w-md text-2xl font-semibold leading-snug">
            Från terminsblock till enskild lektion – med Skolverkets kursplaner och betygskriterier ett klick bort.
          </p>
        </div>
      </aside>
    </div>
  );
}
