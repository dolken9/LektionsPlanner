"use client";

import { useState, useTransition } from "react";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui";

/** Tvåstegs-radering utan webbläsarens confirm-dialog. */
export function DeleteButton({ action, label = "Ta bort" }: { action: () => Promise<void>; label?: string }) {
  const [confirming, setConfirming] = useState(false);
  const [pending, start] = useTransition();
  if (!confirming) {
    return (
      <Button variant="ghost" type="button" onClick={() => setConfirming(true)} className="text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/15 hover:text-rose-700 dark:hover:text-rose-300">
        <Trash2 className="size-4" /> {label}
      </Button>
    );
  }
  return (
    <div className="flex items-center gap-2">
      <span className="text-sm text-slate-600 dark:text-slate-400">Säker?</span>
      <Button variant="danger" type="button" disabled={pending} onClick={() => start(() => action())}>
        {pending ? "Tar bort…" : "Ja, ta bort"}
      </Button>
      <Button variant="secondary" type="button" onClick={() => setConfirming(false)}>
        Avbryt
      </Button>
    </div>
  );
}

export function ActionButton({
  action,
  children,
  variant = "secondary",
}: {
  action: () => Promise<void>;
  children: React.ReactNode;
  variant?: "primary" | "secondary" | "ghost";
}) {
  const [pending, start] = useTransition();
  return (
    <Button type="button" variant={variant} disabled={pending} onClick={() => start(() => action())}>
      {children}
    </Button>
  );
}
