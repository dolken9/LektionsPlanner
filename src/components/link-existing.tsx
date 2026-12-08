"use client";

import Link from "next/link";
import { useEffect, useMemo, useState, useTransition } from "react";
import { Link2, Link2Off, Search, X } from "lucide-react";
import { Button, Select, cn } from "@/components/ui";
import { SubjectTag } from "@/components/bits";

type SubjectLike = { name: string; grade_span: string; color: string } | null;

export type LinkCandidate = {
  id: string;
  title: string;
  /** Kort rad under rubriken, t.ex. datum. */
  meta: string;
  subjectId: string | null;
  subject: SubjectLike;
  /** Namnet på föräldern den redan ligger i (annat block/område), annars null. */
  linkedTo: string | null;
};

/** Ämnen matchar om de är lika, eller om någon av dem saknar ämne. */
function subjectMatches(a: string | null, b: string | null) {
  return !a || !b || a === b;
}

/**
 * Knappen "Lägg till befintlig" med en dialog där man bockar i befintliga
 * områdesplaneringar/lektioner och kopplar dem till föräldern.
 */
export function AddExisting({
  noun,
  parentLabel,
  parentSubjectId,
  candidates,
  action,
  size = "md",
}: {
  /** Pluralform, t.ex. "områdesplaneringar". */
  noun: string;
  /** T.ex. "blocket" eller "området". */
  parentLabel: string;
  parentSubjectId: string | null;
  candidates: LinkCandidate[];
  action: (ids: string[]) => Promise<void>;
  size?: "sm" | "md";
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button type="button" variant="secondary" size={size} onClick={() => setOpen(true)}>
        <Link2 className="size-4" /> Lägg till befintlig
      </Button>
      {open && (
        <AddExistingDialog
          noun={noun}
          parentLabel={parentLabel}
          parentSubjectId={parentSubjectId}
          candidates={candidates}
          action={action}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  );
}

function AddExistingDialog({
  noun,
  parentLabel,
  parentSubjectId,
  candidates,
  action,
  onClose,
}: {
  noun: string;
  parentLabel: string;
  parentSubjectId: string | null;
  candidates: LinkCandidate[];
  action: (ids: string[]) => Promise<void>;
  onClose: () => void;
}) {
  const [query, setQuery] = useState("");
  const [allSubjects, setAllSubjects] = useState(false);
  const [includeLinked, setIncludeLinked] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const [pending, start] = useTransition();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const otherSubjectCount = candidates.filter((c) => !subjectMatches(c.subjectId, parentSubjectId)).length;
  const linkedCount = candidates.filter((c) => c.linkedTo).length;

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return candidates.filter(
      (c) =>
        (allSubjects || subjectMatches(c.subjectId, parentSubjectId)) &&
        (includeLinked || !c.linkedTo) &&
        (!q || c.title.toLowerCase().includes(q)),
    );
  }, [candidates, query, allSubjects, includeLinked, parentSubjectId]);

  const toggle = (id: string) => setSelected((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]));
  const movingCount = selected.filter((id) => candidates.find((c) => c.id === id)?.linkedTo).length;

  const submit = () =>
    start(async () => {
      await action(selected);
      onClose();
    });

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center p-4 sm:items-center" role="dialog" aria-modal="true" aria-labelledby="add-existing-title">
      <div className="absolute inset-0 bg-slate-900/40 dark:bg-black/60" onClick={onClose} />
      <div className="relative flex max-h-[85vh] w-full max-w-lg flex-col rounded-2xl bg-white dark:bg-slate-900 shadow-xl ring-1 ring-slate-200 dark:ring-slate-800">
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 dark:border-slate-800 px-5 py-4">
          <div>
            <h2 id="add-existing-title" className="font-semibold text-slate-900 dark:text-slate-100">Lägg till befintliga {noun}</h2>
            <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">Bocka i de du vill koppla till {parentLabel}.</p>
          </div>
          <button type="button" onClick={onClose} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-600 dark:hover:text-slate-300" aria-label="Stäng">
            <X className="size-5" />
          </button>
        </div>

        <div className="space-y-3 border-b border-slate-100 dark:border-slate-800 px-5 py-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Sök på rubrik…"
              autoFocus
              className="block h-10 w-full rounded-lg border-0 bg-white dark:bg-slate-950/40 pl-9 pr-3 text-sm text-slate-900 dark:text-slate-100 shadow-sm ring-1 ring-inset ring-slate-300 dark:ring-slate-700 placeholder:text-slate-400 focus:ring-2 focus:ring-inset focus:ring-indigo-500"
            />
          </div>
          <div className="flex flex-wrap gap-x-5 gap-y-1.5 text-sm text-slate-600 dark:text-slate-400">
            {linkedCount > 0 && (
              <label className="inline-flex items-center gap-2">
                <input type="checkbox" checked={includeLinked} onChange={(e) => setIncludeLinked(e.target.checked)} className="size-4 rounded accent-indigo-600" />
                Visa även de som redan är kopplade ({linkedCount})
              </label>
            )}
            {parentSubjectId && otherSubjectCount > 0 && (
              <label className="inline-flex items-center gap-2">
                <input type="checkbox" checked={allSubjects} onChange={(e) => setAllSubjects(e.target.checked)} className="size-4 rounded accent-indigo-600" />
                Visa andra ämnen ({otherSubjectCount})
              </label>
            )}
          </div>
        </div>

        <ul className="min-h-24 flex-1 overflow-y-auto px-2 py-2">
          {visible.length === 0 ? (
            <li className="px-3 py-8 text-center text-sm text-slate-500 dark:text-slate-400">
              {candidates.length === 0 ? `Det finns inga andra ${noun} att lägga till.` : `Inga ${noun} matchar.`}
            </li>
          ) : (
            visible.map((c) => {
              const checked = selected.includes(c.id);
              return (
                <li key={c.id}>
                  <label
                    className={cn(
                      "flex cursor-pointer items-start gap-3 rounded-xl px-3 py-2.5 transition hover:bg-slate-50 dark:hover:bg-slate-800/50",
                      checked && "bg-indigo-50/70 dark:bg-indigo-500/10",
                    )}
                  >
                    <input type="checkbox" checked={checked} onChange={() => toggle(c.id)} className="mt-0.5 size-4 shrink-0 rounded accent-indigo-600" />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-medium text-slate-900 dark:text-slate-100">{c.title}</div>
                      <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                        <span>{c.meta}</span>
                        <SubjectTag subject={c.subject} />
                        {c.linkedTo && <span className="text-amber-700 dark:text-amber-400">Ligger i: {c.linkedTo}</span>}
                      </div>
                    </div>
                  </label>
                </li>
              );
            })
          )}
        </ul>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 dark:border-slate-800 px-5 py-3">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {movingCount > 0 ? `${movingCount} flyttas från där de ligger nu.` : selected.length ? `${selected.length} valda` : ""}
          </p>
          <div className="flex gap-2">
            <Button type="button" variant="secondary" onClick={onClose}>Avbryt</Button>
            <Button type="button" disabled={!selected.length || pending} onClick={submit}>
              {pending ? "Kopplar…" : `Lägg till${selected.length ? ` (${selected.length})` : ""}`}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

export type ParentOption = { id: string; title: string; subjectId: string | null; meta?: string };

/**
 * Raden på en områdesplanerings/lektions egen sida som visar vilket block/område den
 * hör till, och där man kan koppla, byta eller koppla loss.
 */
export function ParentLink({
  icon,
  label,
  noneLabel,
  connectLabel,
  current,
  options,
  itemSubjectId,
  action,
}: {
  icon: React.ReactNode;
  /** T.ex. "Del av blocket". */
  label: string;
  /** T.ex. "Fristående – inte kopplad till något block". */
  noneLabel: string;
  /** T.ex. "Koppla till block". */
  connectLabel: string;
  current: { id: string; title: string; href: string } | null;
  options: ParentOption[];
  itemSubjectId: string | null;
  action: (parentId: string | null) => Promise<void>;
}) {
  const [editing, setEditing] = useState(false);
  const [allSubjects, setAllSubjects] = useState(false);
  const [choice, setChoice] = useState(current?.id ?? "");
  const [pending, start] = useTransition();

  const matching = options.filter((o) => subjectMatches(o.subjectId, itemSubjectId));
  const shown = allSubjects ? options : options.filter((o) => subjectMatches(o.subjectId, itemSubjectId) || o.id === current?.id);
  const hidden = options.length - matching.length;

  const run = (id: string | null) =>
    start(async () => {
      await action(id);
      setEditing(false);
    });

  const box = "mb-6 flex flex-wrap items-center gap-3 rounded-xl bg-white dark:bg-slate-900 px-4 py-3 text-sm ring-1 ring-slate-200 dark:ring-slate-800";

  if (editing) {
    return (
      <div className={box}>
        {icon}
        <Select value={choice} onChange={(e) => setChoice(e.target.value)} className="h-9 w-auto min-w-56 flex-1 sm:flex-none" autoFocus>
          <option value="">Välj…</option>
          {shown.map((o) => (
            <option key={o.id} value={o.id}>
              {o.title}
              {o.meta ? ` (${o.meta})` : ""}
            </option>
          ))}
        </Select>
        {itemSubjectId && hidden > 0 && (
          <label className="inline-flex items-center gap-2 text-slate-600 dark:text-slate-400">
            <input type="checkbox" checked={allSubjects} onChange={(e) => setAllSubjects(e.target.checked)} className="size-4 rounded accent-indigo-600" />
            Visa andra ämnen ({hidden})
          </label>
        )}
        <div className="ml-auto flex gap-2">
          <Button type="button" variant="secondary" size="sm" onClick={() => setEditing(false)}>Avbryt</Button>
          <Button type="button" size="sm" disabled={!choice || choice === current?.id || pending} onClick={() => run(choice)}>
            {pending ? "Sparar…" : "Spara"}
          </Button>
        </div>
      </div>
    );
  }

  if (!current) {
    return (
      <div className="mb-6 flex flex-wrap items-center gap-3 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-white/60 dark:bg-slate-900/60 px-4 py-3 text-sm">
        <span className="text-slate-400 dark:text-slate-500">{icon}</span>
        <span className="text-slate-500 dark:text-slate-400">{noneLabel}</span>
        {options.length > 0 && (
          <Button type="button" variant="secondary" size="sm" className="ml-auto" onClick={() => setEditing(true)}>
            <Link2 className="size-4" /> {connectLabel}
          </Button>
        )}
      </div>
    );
  }

  return (
    <div className={box}>
      {icon}
      <span className="text-slate-500 dark:text-slate-400">{label}</span>
      <Link href={current.href} className="font-medium hover:text-indigo-700 dark:hover:text-indigo-300">{current.title}</Link>
      <div className="ml-auto flex gap-1">
        {options.length > 1 && (
          <Button type="button" variant="ghost" size="sm" onClick={() => setEditing(true)}>Byt</Button>
        )}
        <Button type="button" variant="ghost" size="sm" disabled={pending} onClick={() => run(null)}>
          <Link2Off className="size-4" /> Koppla loss
        </Button>
      </div>
    </div>
  );
}

/** Liten knapp för att koppla loss ett barn (område/lektion) från sidan för föräldern. */
export function UnlinkButton({ action, title, withLabel = false }: { action: () => Promise<void>; title: string; withLabel?: boolean }) {
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      disabled={pending}
      onClick={() => start(() => action())}
      className="inline-flex shrink-0 items-center gap-1.5 rounded-lg p-2 text-xs text-slate-400 transition hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-700 dark:hover:text-slate-200 disabled:opacity-50"
    >
      <Link2Off className="size-4" />
      {withLabel && <span>{pending ? "Kopplar loss…" : "Koppla loss"}</span>}
    </button>
  );
}
