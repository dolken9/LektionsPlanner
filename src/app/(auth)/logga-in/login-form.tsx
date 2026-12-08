"use client";

import { useActionState } from "react";
import { signIn, type AuthState } from "../actions";
import { Alert, Button, Field, Input } from "@/components/ui";

export function LoginForm() {
  const [state, action, pending] = useActionState<AuthState, FormData>(signIn, undefined);
  return (
    <form action={action} className="space-y-4">
      <Field label="E-post" htmlFor="email">
        <Input id="email" name="email" type="email" autoComplete="email" required placeholder="namn@skola.se" />
      </Field>
      <Field label="Lösenord" htmlFor="password">
        <Input id="password" name="password" type="password" autoComplete="current-password" required />
      </Field>
      {state?.error && <Alert>{state.error}</Alert>}
      <Button type="submit" disabled={pending} className="w-full" size="lg">
        {pending ? "Loggar in…" : "Logga in"}
      </Button>
    </form>
  );
}
