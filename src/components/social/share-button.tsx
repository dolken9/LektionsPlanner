"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { Share2, UsersRound, X } from "lucide-react";
import { sharePlanning, unshare } from "@/app/(app)/social-actions";
import type { FormState } from "@/app/(app)/actions";
import type { PlanningType } from "@/lib/social-shared";
import { Alert, Badge, Button, Select } from "@/components/ui";

type ChatOption = { id: string; title: string; is_group: boolean };
type Share = { share_id: string; chat_id: string; chat_title: string; is_group: boolean; can_edit: boolean };

/** Dela en egen planering med en vän eller grupp, och se var den redan är delad. */
export function ShareButton({ type, id, chats, shares }: { type: PlanningType; id: string; chats: ChatOption[]; shares: Share[] }) {
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState<FormState, FormData>(sharePlanning.bind(null, type, id), undefined);
  const groups = chats.filter((c) => c.is_group);
  const people = chats.filter((c) => !c.is_group);

  return (
    <div className="relative">
      <Button variant="secondary" type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
        <Share2 className="size-4" /> Dela{shares.length ? ` (${shares.length})` : ""}
      </Button>
      {open && (
        <div className="absolute right-0 z-30 mt-2 w-80 space-y-4 rounded-xl bg-white p-4 text-left shadow-xl ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800">
          <div className="flex items-center justify-between">
            <div className="text-sm font-semibold">Dela och samplanera</div>
            <button type="button" onClick={() => setOpen(false)} className="rounded p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800" aria-label="Stäng">
              <X className="size-4" />
            </button>
          </div>
          {shares.length > 0 && (
            <ul className="space-y-1.5">
              {shares.map((s) => (
                <li key={s.share_id} className="flex items-center gap-2 text-sm">
                  {s.is_group && <UsersRound className="size-3.5 shrink-0 text-slate-400" />}
                  <Link href={s.is_group ? `/grupper/${s.chat_id}` : `/chatt/${s.chat_id}`} className="min-w-0 flex-1 truncate hover:underline">{s.chat_title}</Link>
                  <Badge>{s.can_edit ? "Redigera" : "Läsa"}</Badge>
                  <button type="button" onClick={() => void unshare(s.share_id)} className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/15" title="Sluta dela">
                    <X className="size-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          )}
          {chats.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Du behöver en <Link href="/vanner" className="text-indigo-600 hover:underline dark:text-indigo-400">vän</Link> eller en{" "}
              <Link href="/grupper" className="text-indigo-600 hover:underline dark:text-indigo-400">grupp</Link> att dela med.
            </p>
          ) : (
            <form action={action} className="space-y-3">
              <Select name="chat_id" required defaultValue="" aria-label="Dela med">
                <option value="" disabled>Dela med…</option>
                {groups.length > 0 && (
                  <optgroup label="Grupper">{groups.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}</optgroup>
                )}
                {people.length > 0 && (
                  <optgroup label="Vänner">{people.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}</optgroup>
                )}
              </Select>
              <label className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300">
                <input type="checkbox" name="can_edit" defaultChecked className="size-4 rounded border-slate-300 text-indigo-600" />
                Får redigera (samplanering)
              </label>
              {type !== "lesson" && (
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {type === "block" ? "Områdesplaneringar och lektioner i blocket delas också." : "Lektionerna i områdesplaneringen delas också."}
                </p>
              )}
              {state?.error && <Alert>{state.error}</Alert>}
              {state?.ok && <Alert tone="success">Delad!</Alert>}
              <Button type="submit" size="sm" disabled={pending} className="w-full">{pending ? "Delar…" : "Dela"}</Button>
            </form>
          )}
        </div>
      )}
    </div>
  );
}
