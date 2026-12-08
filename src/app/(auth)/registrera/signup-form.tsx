"use client";

import { useActionState } from "react";
import { signUp, type AuthState } from "../actions";
import { Alert, Button, Field, Input } from "@/components/ui";

export function SignUpForm() {
  const [state, action, pending] = useActionState<AuthState, FormData>(signUp, undefined);
  if (state?.message) return <Alert tone="success">{state.message}</Alert>;
  return (
    <form action={action} className="space-y-4">
      <Field label="Namn" htmlFor="full_name">
        <Input id="full_name" name="full_name" autoComplete="name" required placeholder="Förnamn Efternamn" />
      </Field>
      <Field label="E-post" htmlFor="email">
        <Input id="email" name="email" type="email" autoComplete="email" required placeholder="namn@skola.se" />
      </Field>
      <Field label="Lösenord" htmlFor="password" hint="Minst 8 tecken.">
        <Input id="password" name="password" type="password" autoComplete="new-password" minLength={8} required />
      </Field>
      {state?.error && <Alert>{state.error}</Alert>}
      <Button type="submit" disabled={pending} className="w-full" size="lg">
        {pending ? "Skapar konto…" : "Skapa konto"}
      </Button>
    </form>
  );
}
