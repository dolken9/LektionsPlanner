"use client";

import { useActionState, useState } from "react";
import { saveSkola24, type FormState } from "../actions";
import { Alert, Button, Field, Input, Select } from "@/components/ui";

type Unit = { guid: string; name: string; teachersPublic: boolean | null };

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

export function Skola24Form({
  host: savedHost,
  unitGuid: savedUnitGuid,
  unitName: savedUnitName,
  signature: savedSignature,
  hasSchool,
}: {
  host: string;
  unitGuid: string;
  unitName: string;
  signature: string;
  hasSchool: boolean;
}) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveSkola24, undefined);
  const [host, setHost] = useState(savedHost);
  const [units, setUnits] = useState<Unit[] | null>(null);
  const [unitGuid, setUnitGuid] = useState(savedUnitGuid);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const connected = Boolean(savedHost && savedUnitGuid && savedSignature);
  const unitName = units?.find((u) => u.guid === unitGuid)?.name ?? (unitGuid === savedUnitGuid ? savedUnitName : "");
  const picked = units?.find((u) => u.guid === unitGuid);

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
          <Select id="skola24_unit_guid" name="skola24_unit_guid" value={unitGuid} onChange={(e) => setUnitGuid(e.target.value)} required>
            <option value="">Välj skola…</option>
            {units.map((u) => <option key={u.guid} value={u.guid}>{u.name}</option>)}
          </Select>
        ) : (
          <>
            <Input value={savedUnitName || "Hämta skolorna först"} disabled />
            <input type="hidden" name="skola24_unit_guid" value={unitGuid} />
          </>
        )}
      </Field>
      <input type="hidden" name="skola24_unit_name" value={unitName} />
      {picked?.teachersPublic === false && (
        <Alert tone="info">Den här skolan verkar inte visa lärarscheman öppet. Det kan ändå fungera med lärarkoden, men om veckovyn blir tom är det därför.</Alert>
      )}

      <Field label="Lärarkod (signatur)" htmlFor="skola24_signature" hint="Samma kod som du söker på i Skola24, oftast tre eller fyra bokstäver.">
        <Input id="skola24_signature" name="skola24_signature" defaultValue={savedSignature} placeholder="t.ex. ABC" maxLength={40} className="max-w-48 uppercase" />
      </Field>

      {!hasSchool && (
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" name="set_school" defaultChecked className="size-4 rounded border-slate-300 dark:border-slate-700 text-indigo-600 dark:text-indigo-400" />
          Använd skolan som skola i min profil
        </label>
      )}

      {state?.error && <Alert>{state.error}</Alert>}
      {state?.ok && <Alert tone="success">Sparat! Ditt schema visas under Lektioner.</Alert>}
      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={pending}>{pending ? "Sparar…" : "Spara"}</Button>
        {connected && (
          <Button type="submit" name="intent" value="remove" variant="ghost" disabled={pending} formNoValidate>
            Ta bort koppling
          </Button>
        )}
      </div>
    </form>
  );
}
