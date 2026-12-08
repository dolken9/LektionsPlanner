"use client";

import { useActionState, useState } from "react";
import { saveSkola24, type FormState } from "../actions";
import { Alert, Button, Field, Input } from "@/components/ui";
import { Combobox } from "@/components/combobox";

type Unit = { guid: string; name: string };

/** Några vanliga kommuner. Andra skrivs in för hand, adressen syns på skolans schemasida. */
const SUGGESTED_HOSTS = [
  "goteborg.skola24.se",
  "malmo.skola24.se",
  "uppsala.skola24.se",
  "linkoping.skola24.se",
  "orebro.skola24.se",
  "vasteras.skola24.se",
  "helsingborg.skola24.se",
  "norrkoping.skola24.se",
  "jonkoping.skola24.se",
  "umea.skola24.se",
  "lund.skola24.se",
  "boras.skola24.se",
];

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

  async function loadUnits() {
    setLoading(true);
    setLoadError(null);
    try {
      const res = await fetch(`/api/skola24/units?host=${encodeURIComponent(host)}`);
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
      <Field label="Kommun i Skola24" htmlFor="skola24_host" hint="Adressen till kommunens schema, t.ex. goteborg.skola24.se.">
        <div className="flex gap-2">
          <Input
            id="skola24_host"
            name="skola24_host"
            list="skola24-hosts"
            value={host}
            onChange={(e) => setHost(e.target.value)}
            placeholder="goteborg.skola24.se"
            autoComplete="off"
          />
          <datalist id="skola24-hosts">
            {SUGGESTED_HOSTS.map((h) => <option key={h} value={h} />)}
          </datalist>
          <Button type="button" variant="secondary" onClick={loadUnits} disabled={loading || !host.trim()}>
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
