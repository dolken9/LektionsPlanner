"use client";

import { useActionState, useEffect, useRef } from "react";
import { Share2 } from "lucide-react";
import { shareInChat } from "@/app/(app)/social-actions";
import type { FormState } from "@/app/(app)/actions";
import type { OwnPlanningOptions } from "@/lib/social";
import { Alert, Button, Select } from "@/components/ui";

/** Välj en egen planering och dela den i chatten/gruppen. */
export function ShareInChatForm({ chatId, options }: { chatId: string; options: OwnPlanningOptions }) {
  const [state, action, pending] = useActionState<FormState, FormData>(shareInChat.bind(null, chatId), undefined);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state?.ok) ref.current?.reset();
  }, [state]);
  const empty = !options.block.length && !options.area.length && !options.lesson.length;
  if (empty) return <p className="text-sm text-slate-500 dark:text-slate-400">Du har inga egna planeringar att dela än.</p>;
  return (
    <form ref={ref} action={action} className="space-y-3">
      <Select name="item" required defaultValue="" aria-label="Planering att dela">
        <option value="" disabled>Välj planering…</option>
        {options.block.length > 0 && (
          <optgroup label="Blockplaneringar">
            {options.block.map((o) => <option key={o.id} value={`block:${o.id}`}>{o.title}</option>)}
          </optgroup>
        )}
        {options.area.length > 0 && (
          <optgroup label="Områdesplaneringar">
            {options.area.map((o) => <option key={o.id} value={`area:${o.id}`}>{o.title}</option>)}
          </optgroup>
        )}
        {options.lesson.length > 0 && (
          <optgroup label="Lektioner">
            {options.lesson.map((o) => <option key={o.id} value={`lesson:${o.id}`}>{o.title} ({o.date})</option>)}
          </optgroup>
        )}
      </Select>
      <label className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300">
        <input type="checkbox" name="can_edit" defaultChecked className="size-4 rounded border-slate-300 text-indigo-600" />
        Låt andra redigera (samplanering)
      </label>
      {state?.error && <Alert>{state.error}</Alert>}
      {state?.ok && <Alert tone="success">Planeringen är delad.</Alert>}
      <Button type="submit" variant="secondary" size="sm" disabled={pending}><Share2 className="size-4" /> {pending ? "Delar…" : "Dela"}</Button>
    </form>
  );
}
