import { Palette } from "lucide-react";
import { setClassColor, setScheduleColorBy } from "../actions";
import { CLASS_COLORS, CLASS_COLOR_KEYS, classColorKey, classKey, type ScheduleColors } from "@/lib/class-colors";
import { cn } from "@/components/ui";

/** Val av färger i Ditt schema: efter ämne eller klass, och en färg per klass. */
export function ScheduleColorSettings({ classNames, colors }: { classNames: string[]; colors: ScheduleColors }) {
  const seen = new Set<string>();
  const classes = classNames
    .filter((n) => n && !seen.has(classKey(n)) && seen.add(classKey(n)))
    .sort((a, b) => a.localeCompare(b, "sv", { numeric: true }));

  return (
    <div className="mb-4 rounded-xl bg-slate-50 dark:bg-slate-800/40 p-3 ring-1 ring-slate-200 dark:ring-slate-800">
      <div className="flex flex-wrap items-center gap-3">
        <span className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-700 dark:text-slate-300">
          <Palette className="size-4" /> Färg efter
        </span>
        <div className="inline-flex rounded-lg bg-white dark:bg-slate-900 p-0.5 ring-1 ring-slate-200 dark:ring-slate-700" role="group" aria-label="Färg efter">
          {([["subject", "Ämne"], ["class", "Klass"]] as const).map(([by, label]) => (
            <form key={by} action={setScheduleColorBy.bind(null, by)}>
              <button
                aria-pressed={colors.by === by}
                className={cn(
                  "rounded-md px-3 py-1 text-sm font-medium transition",
                  colors.by === by
                    ? "bg-indigo-600 text-white dark:bg-indigo-500"
                    : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800",
                )}
              >
                {label}
              </button>
            </form>
          ))}
        </div>
      </div>

      {colors.by === "class" && (
        classes.length === 0 ? (
          <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">Lektionerna i ditt schema har ingen klass än.</p>
        ) : (
          <ul className="mt-3 grid gap-2 sm:grid-cols-2">
            {classes.map((name) => {
              const current = classColorKey(name, colors.classColors);
              return (
                <li key={name} className="flex flex-wrap items-center gap-3">
                  <span className="inline-flex min-w-14 items-center gap-1.5 text-sm font-semibold text-slate-800 dark:text-slate-100">
                    <span className={cn("size-3 rounded-full", CLASS_COLORS[current].dot)} /> {name}
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {CLASS_COLOR_KEYS.map((k) => (
                      <form key={k} action={setClassColor.bind(null, name, k)}>
                        <button
                          title={`${CLASS_COLORS[k].label} för ${name}`}
                          aria-label={`${CLASS_COLORS[k].label} för ${name}`}
                          aria-pressed={current === k}
                          className={cn(
                            "block size-5 rounded-full ring-offset-1 dark:ring-offset-slate-900 transition hover:scale-110",
                            CLASS_COLORS[k].dot,
                            current === k && "ring-2 ring-slate-900 dark:ring-slate-100",
                          )}
                        />
                      </form>
                    ))}
                  </div>
                </li>
              );
            })}
          </ul>
        )
      )}
    </div>
  );
}
