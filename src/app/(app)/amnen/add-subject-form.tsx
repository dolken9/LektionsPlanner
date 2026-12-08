"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { addSubject, type FormState } from "../actions";
import { GRADE_SPANS, GRADE_SPAN_LABELS, SKOLVERKET_SUBJECTS } from "@/lib/constants";
import { Alert, Button, Field, Input, Select } from "@/components/ui";
import { ColorPicker } from "@/components/forms/shared";

export function AddSubjectForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(addSubject, undefined);
  const [code, setCode] = useState(SKOLVERKET_SUBJECTS[0].code);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state?.ok) ref.current?.reset();
  }, [state]);

  return (
    <form ref={ref} action={action} className="space-y-4">
      <Field label="Ämne" htmlFor="code">
        <Select id="code" name="code" value={code} onChange={(e) => setCode(e.target.value)}>
          {SKOLVERKET_SUBJECTS.map((s) => (
            <option key={s.code} value={s.code}>{s.name}</option>
          ))}
          <option value="">Eget ämne (utan kursplan)…</option>
        </Select>
      </Field>
      {code === "" && (
        <Field label="Namn på ämnet" htmlFor="custom_name">
          <Input id="custom_name" name="custom_name" placeholder="t.ex. Elevens val" />
        </Field>
      )}
      <Field label="Stadium" htmlFor="grade_span">
        <Select id="grade_span" name="grade_span" defaultValue="7-9">
          {GRADE_SPANS.map((s) => (
            <option key={s} value={s}>{GRADE_SPAN_LABELS[s]}</option>
          ))}
        </Select>
      </Field>
      <Field label="Färg">
        <ColorPicker />
      </Field>
      {state?.error && <Alert>{state.error}</Alert>}
      {state?.ok && <Alert tone="success">Ämnet är tillagt.</Alert>}
      <Button type="submit" disabled={pending} className="w-full">{pending ? "Lägger till…" : "Lägg till"}</Button>
    </form>
  );
}
