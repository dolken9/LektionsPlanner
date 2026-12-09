"use client";

import { useActionState, useState } from "react";
import { Pencil, UsersRound } from "lucide-react";
import { createGroup, updateGroup } from "../social-actions";
import type { FormState } from "../actions";
import { Alert, Button, Field, Input, Textarea } from "@/components/ui";

type FriendOption = { user_id: string; name: string; email: string };

export function FriendPicker({ friends, name = "members" }: { friends: FriendOption[]; name?: string }) {
  if (!friends.length) return <p className="text-sm text-slate-500 dark:text-slate-400">Inga vänner att välja. Lägg till vänner först.</p>;
  return (
    <div className="max-h-56 space-y-1 overflow-y-auto rounded-lg p-1 ring-1 ring-inset ring-slate-200 dark:ring-slate-800">
      {friends.map((f) => (
        <label key={f.user_id} className="flex cursor-pointer items-center gap-3 rounded-md px-2 py-1.5 hover:bg-slate-50 dark:hover:bg-slate-800/40">
          <input type="checkbox" name={name} value={f.user_id} className="size-4 rounded border-slate-300 text-indigo-600" />
          <span className="min-w-0">
            <span className="block truncate text-sm">{f.name}</span>
            <span className="block truncate text-xs text-slate-500 dark:text-slate-400">{f.email}</span>
          </span>
        </label>
      ))}
    </div>
  );
}

export function CreateGroupForm({ friends }: { friends: FriendOption[] }) {
  const [state, action, pending] = useActionState<FormState, FormData>(createGroup, undefined);
  return (
    <form action={action} className="space-y-4">
      <Field label="Namn" htmlFor="g-name">
        <Input id="g-name" name="name" required maxLength={80} placeholder="t.ex. NO-laget åk 7–9" />
      </Field>
      <Field label="Beskrivning (valfritt)" htmlFor="g-desc">
        <Textarea id="g-desc" name="description" maxLength={500} className="min-h-16" placeholder="Vad gruppen planerar tillsammans" />
      </Field>
      <Field label="Medlemmar">
        <FriendPicker friends={friends} />
      </Field>
      {state?.error && <Alert>{state.error}</Alert>}
      <Button type="submit" disabled={pending} className="w-full"><UsersRound className="size-4" /> {pending ? "Skapar…" : "Skapa grupp"}</Button>
    </form>
  );
}

export function EditGroupForm({ chatId, name, description }: { chatId: string; name: string; description: string | null }) {
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState<FormState, FormData>(async (prev: FormState, fd: FormData) => {
    const res = await updateGroup(chatId, prev, fd);
    if (res?.ok) setOpen(false);
    return res;
  }, undefined);
  if (!open) {
    return (
      <Button variant="secondary" type="button" onClick={() => setOpen(true)}><Pencil className="size-4" /> Ändra</Button>
    );
  }
  return (
    <form action={action} className="w-full space-y-3 rounded-xl bg-white p-4 ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800 sm:w-96">
      <Input name="name" defaultValue={name} required maxLength={80} aria-label="Gruppens namn" />
      <Textarea name="description" defaultValue={description ?? ""} maxLength={500} className="min-h-16" aria-label="Beskrivning" />
      {state?.error && <Alert>{state.error}</Alert>}
      <div className="flex gap-2">
        <Button type="submit" size="sm" disabled={pending}>Spara</Button>
        <Button type="button" size="sm" variant="ghost" onClick={() => setOpen(false)}>Avbryt</Button>
      </div>
    </form>
  );
}
