import { ButtonLink } from "@/components/ui";

export default function NotFound() {
  return (
    <div className="grid min-h-[60vh] place-items-center px-6 text-center">
      <div>
        <p className="text-sm font-semibold text-accent-600 dark:text-accent-400">404</p>
        <h1 className="mt-2 text-2xl font-semibold">Sidan hittades inte</h1>
        <p className="mt-2 text-slate-500 dark:text-slate-400">Den kan ha tagits bort, eller så har länken blivit fel.</p>
        <ButtonLink href="/oversikt" className="mt-6">Till översikten</ButtonLink>
      </div>
    </div>
  );
}
