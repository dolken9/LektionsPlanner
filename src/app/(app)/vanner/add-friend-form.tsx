"use client";

import { useActionState, useEffect, useRef } from "react";
import { UserPlus } from "lucide-react";
import { sendFriendRequest } from "../social-actions";
import type { FormState } from "../actions";
import { Alert, Button, Input } from "@/components/ui";

export function AddFriendForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(sendFriendRequest, undefined);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state?.ok) ref.current?.reset();
  }, [state]);
  return (
    <form ref={ref} action={action} className="space-y-3">
      <div className="flex flex-col gap-2 sm:flex-row">
        <Input name="email" type="email" required placeholder="kollega@skola.se" aria-label="E-postadress" autoComplete="off" />
        <Button type="submit" disabled={pending}>
          <UserPlus className="size-4" /> {pending ? "Skickar…" : "Lägg till vän"}
        </Button>
      </div>
      {state?.error && <Alert>{state.error}</Alert>}
      {state?.ok && <Alert tone="success">Klart! Ni blir vänner när kollegan har godkänt förfrågan.</Alert>}
    </form>
  );
}
