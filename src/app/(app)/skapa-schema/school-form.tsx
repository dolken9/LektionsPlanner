"use client";

import { useActionState, useState } from "react";
import { saveSkola24, type FormState } from "../actions";
import { Alert, Button, Field } from "@/components/ui";
import { Combobox } from "@/components/combobox";
import { KOMMUNER, kommunHost } from "@/lib/kommuner";

const KOMMUN_OPTIONS = KOMMUNER.map((k) => ({ value: kommunHost(k), label: k, hint: kommunHost(k) }));

/** Gör om en inskriven adress (t.ex. "https://x.skola24.se/...") till "x.skola24.se". */
function toHost(q: string) {
  const s = q.trim().toLowerCase().replace(/^https?:\/\//, "").replace(/\/.*$/, "");
  const host = s.endsWith(".skola24.se") ? s : `${s.replace(/\.$/, "")}.skola24.se`;
  return /^[a-z0-9-]+\.skola24\.se$/.test(host) ? host : null;
}

type Unit = { guid: string; name: string };


export function SchoolForm({
  host: savedHost,
  unitGuid: savedUnitGuid,
  unitName: savedUnitName,
  hasSchool,
}: {
  host: string;
  unitGuid: string;
  unitName: string;
  hasSchool: boolean;
}) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveSkola24, undefined);
  const [host, setHost] = useState(savedHost);
  const [units, setUnits] = useState<Unit[] | null>(null);
  const [unitGuid, setUnitGuid] = useState(savedUnitGuid);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const unitName = units?.find((u) => u.guid === unitGuid)?.name ?? (unitGuid === savedUnitGuid ? savedUnitName : "");

  async function loadUnits(target = host) {
    setLoading(true);
    setLoadError(null);
    try {
      const res = await fetch(`/api/skola24/units?host=${encodeURIComponent(target)}`);
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Kunde inte hämta skolorna.");
      setHost(json.host);
      setUnits(json.units);
      if (!json.units.some((u: Unit) => u.guid === unitGuid)) setUnitGuid("");
    } catch (e) {
      setUnits(null);
      setLoadError(e instanceof Error ? e.message : "Kunde inte hämta skolorna.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form action={action} className="space-y-4">
      <Field label="Kommun i Skola24" htmlFor="skola24_host" hint="Välj din kommun i listan. Har kommunen en annan Skola24-adress kan du skriva den i sökrutan, t.ex. skolanamn.skola24.se.">
        <div className="flex gap-2">
          <Combobox
            id="skola24_host"
            name="skola24_host"
            className="min-w-0 flex-1"
            options={KOMMUN_OPTIONS}
            value={host}
            onChange={(v) => {
              setHost(v);
              setUnits(null);
              setLoadError(null);
              void loadUnits(v);
            }}
            placeholder="Välj kommun…"
            searchPlaceholder="Sök kommun eller skriv adressen…"
            emptyText="Ingen kommun matchar"
            freeText={{
              label: (q) => `Använd adressen ”${toHost(q) ?? q}”`,
              value: (q) => (/[.]/.test(q) ? toHost(q) : null),
            }}
          />
          <Button type="button" variant="secondary" onClick={() => loadUnits()} disabled={loading || !host.trim()}>
            {loading ? "Hämtar…" : "Hämta skolor"}
          </Button>
        </div>
      </Field>
      {loadError && <Alert>{loadError}</Alert>}

      <Field label="Skola" htmlFor="skola24_unit_guid">
        {units ? (
          <Combobox
            id="skola24_unit_guid"
            name="skola24_unit_guid"
            options={units.map((u) => ({ value: u.guid, label: u.name }))}
            value={unitGuid}
            onChange={setUnitGuid}
            placeholder={`Välj bland ${units.length} skolor…`}
            searchPlaceholder="Sök skola…"
            emptyText="Ingen skola matchar"
          />
        ) : (
          <>
            <Combobox options={[]} value="" onChange={() => {}} placeholder={savedUnitName || "Hämta skolorna först"} disabled />
            <input type="hidden" name="skola24_unit_guid" value={unitGuid} />
          </>
        )}
      </Field>
      <input type="hidden" name="skola24_unit_name" value={unitName} />
      {!hasSchool && (
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" name="set_school" defaultChecked className="size-4 rounded border-slate-300 dark:border-slate-700 text-indigo-600 dark:text-indigo-400" />
          Använd skolan som skola i min profil
        </label>
      )}

      {state?.error && <Alert>{state.error}</Alert>}
      {state?.ok && <Alert tone="success">Sparat! Nu kan du välja klasser nedanför.</Alert>}
      <Button type="submit" disabled={pending || !unitGuid}>{pending ? "Sparar…" : "Spara skola"}</Button>
    </form>
  );
}
