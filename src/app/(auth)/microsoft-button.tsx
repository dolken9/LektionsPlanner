"use client";

import { useActionState } from "react";
import { signInWithMicrosoft, type AuthState } from "./actions";
import { Alert } from "@/components/ui";

export function MicrosoftButton({ label = "Fortsätt med Microsoft" }: { label?: string }) {
  const [state, action, pending] = useActionState<AuthState, FormData>(() => signInWithMicrosoft(), undefined);
  return (
    <form action={action} className="space-y-3">
      <button
        type="submit"
        disabled={pending}
        className="flex h-11 w-full items-center justify-center gap-3 rounded-lg bg-white dark:bg-slate-900 text-sm font-medium text-slate-800 dark:text-slate-200 shadow-sm ring-1 ring-inset ring-slate-300 dark:ring-slate-700 transition hover:bg-slate-50 dark:hover:bg-slate-800/40 disabled:opacity-60"
      >
        <svg viewBox="0 0 21 21" className="size-5" aria-hidden>
          <rect x="1" y="1" width="9" height="9" fill="#f25022" />
          <rect x="11" y="1" width="9" height="9" fill="#7fba00" />
          <rect x="1" y="11" width="9" height="9" fill="#00a4ef" />
          <rect x="11" y="11" width="9" height="9" fill="#ffb900" />
        </svg>
        {pending ? "Skickar dig vidare…" : label}
      </button>
      {state?.error && <Alert>{state.error}</Alert>}
    </form>
  );
}

export function Divider() {
  return (
    <div className="my-6 flex items-center gap-3 text-xs text-slate-400 dark:text-slate-500">
      <span className="h-px flex-1 bg-slate-200 dark:bg-slate-700" />
      eller med e-post
      <span className="h-px flex-1 bg-slate-200 dark:bg-slate-700" />
    </div>
  );
}
