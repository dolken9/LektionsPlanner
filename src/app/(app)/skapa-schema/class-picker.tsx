"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Combobox } from "@/components/combobox";

/** Välj klass. Klassens schema visas direkt när den väljs. */
export function ClassPicker({ classes, value, monday }: { classes: { guid: string; name: string }[]; value: string; monday: string }) {
  const router = useRouter();
  const [current, setCurrent] = useState(value);
  const [pending, startTransition] = useTransition();
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Combobox
        className="w-64"
        options={classes.map((c) => ({ value: c.guid, label: c.name }))}
        value={current}
        onChange={(v) => {
          setCurrent(v);
          startTransition(() => router.push(`/skapa-schema?klass=${encodeURIComponent(v)}&vecka=${monday}`, { scroll: false }));
        }}
        placeholder="Välj klass…"
        searchPlaceholder="Sök klass, t.ex. 9C…"
        emptyText="Ingen klass matchar"
      />
      {pending && <span className="text-sm text-slate-500 dark:text-slate-400">Hämtar schemat…</span>}
    </div>
  );
}
