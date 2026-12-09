"use client";

import { useMemo, useState } from "react";
import { Check, Plus, Search, Trash2, X } from "lucide-react";
import { addScheduleSlot, removeScheduleSlot } from "../actions";
import { Combobox } from "@/components/combobox";
import { cn } from "@/components/ui";
import { CATEGORY_ORDER, CATEGORY_STYLES, categoryOf, type SubjectCategory } from "@/lib/subject-colors";

export type ClassLesson = {
  id: string;
  day: number;
  start: string;
  end: string;
  title: string;
  details: string[];
  subjectId: string | null;
  classId: string | null;
  /** Id i lärarens schema om lektionen redan är tillagd. */
  savedId: string | null;
};

const WEEKDAYS = ["Måndag", "Tisdag", "Onsdag", "Torsdag", "Fredag", "Lördag", "Söndag"];

function HiddenFields({ lesson, className }: { lesson: ClassLesson; className: string }) {
  return (
    <>
      <input type="hidden" name="weekday" value={lesson.day} />
      <input type="hidden" name="start" value={lesson.start} />
      <input type="hidden" name="end" value={lesson.end} />
      <input type="hidden" name="title" value={lesson.title} />
      <input type="hidden" name="class_name" value={className} />
      <input type="hidden" name="details" value={lesson.details.join(" · ")} />
      {lesson.subjectId && <input type="hidden" name="subject_id" value={lesson.subjectId} />}
      {lesson.classId && <input type="hidden" name="class_id" value={lesson.classId} />}
    </>
  );
}

function SavedRow({ lesson, compact }: { lesson: ClassLesson; compact?: boolean }) {
  return (
    <form action={removeScheduleSlot} className="mt-1.5 flex items-center justify-between gap-1">
      <input type="hidden" name="id" value={lesson.savedId ?? ""} />
      <span className="flex min-w-0 items-center gap-1 font-medium text-emerald-700 dark:text-emerald-300">
        <Check className="size-3 shrink-0" /> <span className="truncate">{compact ? lesson.title : "I ditt schema"}</span>
      </span>
      <button type="submit" className="shrink-0 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400" aria-label={`Ta bort ${lesson.title} ur mitt schema`}>
        <Trash2 className="size-3.5" />
      </button>
    </form>
  );
}

function AddButton() {
  return (
    <button type="submit" className="flex items-center gap-1 font-medium text-accent-600 dark:text-accent-400 hover:underline">
      <Plus className="size-3" /> Lägg till
    </button>
  );
}

function SingleCard({ lesson, className }: { lesson: ClassLesson; className: string }) {
  const style = CATEGORY_STYLES[categoryOf(lesson.title)];
  return (
    <div className={cn("relative overflow-hidden rounded-xl py-2 pl-3.5 pr-2.5 text-xs ring-1", style.card, lesson.savedId && "shadow-sm")}>
      <span className={cn("absolute inset-y-0 left-0 w-1", style.bar)} />
      <div className="text-slate-500 dark:text-slate-400">{lesson.start}–{lesson.end}</div>
      <div className="font-medium text-slate-800 dark:text-slate-100">{lesson.title}</div>
      {lesson.details.length > 0 && <div className="text-slate-500 dark:text-slate-400">{lesson.details.join(" · ")}</div>}
      {lesson.savedId ? (
        <SavedRow lesson={lesson} />
      ) : (
        <form action={addScheduleSlot} className="mt-1.5">
          <HiddenFields lesson={lesson} className={className} />
          <AddButton />
        </form>
      )}
    </div>
  );
}

/** Flera lektioner samtidigt (t.ex. språkval). Läraren väljer sin i en lista. */
function GroupCard({ lessons, className }: { lessons: ClassLesson[]; className: string }) {
  const cats = new Set(lessons.map((l) => categoryOf(l.title)));
  // Språkval: moderna språk ligger ofta parallellt med svenska som andraspråk eller extra engelska.
  const isLanguage = cats.has("sprak") && [...cats].every((c) => c === "sprak" || c === "svenska" || c === "engelska");
  const cat: SubjectCategory = isLanguage ? "sprak" : cats.size === 1 ? [...cats][0] : "ovrigt";
  const style = CATEGORY_STYLES[cat];
  const open = lessons.filter((l) => !l.savedId);
  const saved = lessons.filter((l) => l.savedId);
  const [chosenId, setChosenId] = useState("");
  const chosen = open.find((l) => l.id === chosenId);
  const end = lessons.reduce((m, l) => (l.end > m ? l.end : m), lessons[0].end);
  const heading = cat === "sprak" ? "Språkval" : `${lessons.length} lektioner samtidigt`;

  return (
    <div className={cn("relative rounded-xl py-2 pl-3.5 pr-2.5 text-xs ring-1", style.card, saved.length > 0 && "shadow-sm")}>
      <span className={cn("absolute inset-y-0 left-0 w-1 rounded-l-xl", style.bar)} />
      <div className="text-slate-500 dark:text-slate-400">{lessons[0].start}–{end}</div>
      <div className="font-medium text-slate-800 dark:text-slate-100">
        {heading} <span className="font-normal text-slate-500 dark:text-slate-400">({lessons.length})</span>
      </div>
      {open.length > 0 && (
        <form action={addScheduleSlot} className="mt-1.5 space-y-1.5" onSubmit={() => setChosenId("")}>
          <Combobox
            size="sm"
            options={open.map((l) => ({ value: l.id, label: l.title, hint: [l.details.join(" · "), l.end !== end ? `slutar ${l.end}` : ""].filter(Boolean).join(" · ") || undefined }))}
            value={chosenId}
            onChange={setChosenId}
            placeholder="Välj din lektion…"
            searchable={open.length > 6}
            searchPlaceholder="Sök…"
          />
          {chosen && (
            <>
              <HiddenFields lesson={chosen} className={className} />
              <AddButton />
            </>
          )}
        </form>
      )}
      {saved.map((l) => <SavedRow key={l.id} lesson={l} compact />)}
    </div>
  );
}

export function ClassSchedule({ lessons, className }: { lessons: ClassLesson[]; className: string }) {
  const [query, setQuery] = useState("");
  const [cats, setCats] = useState<Set<SubjectCategory>>(new Set());

  const present = useMemo(() => {
    const found = new Set(lessons.map((l) => categoryOf(l.title)));
    return CATEGORY_ORDER.filter((c) => found.has(c));
  }, [lessons]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return lessons.filter(
      (l) =>
        (cats.size === 0 || cats.has(categoryOf(l.title))) &&
        (!q || l.title.toLowerCase().includes(q) || l.details.some((d) => d.toLowerCase().includes(q))),
    );
  }, [lessons, query, cats]);

  const days = [1, 2, 3, 4, 5, ...(lessons.some((l) => l.day > 5) ? [6, 7] : [])];
  const toggle = (c: SubjectCategory) =>
    setCats((prev) => {
      const next = new Set(prev);
      if (next.has(c)) next.delete(c);
      else next.add(c);
      return next;
    });

  /** Lektioner som börjar samma dag och tid hamnar i samma ruta. */
  function groupsFor(day: number) {
    const map = new Map<string, ClassLesson[]>();
    for (const l of visible.filter((x) => x.day === day)) {
      const list = map.get(l.start) ?? [];
      list.push(l);
      map.set(l.start, list);
    }
    return [...map.entries()].sort(([a], [b]) => a.localeCompare(b));
  }

  return (
    <div>
      <div className="mb-4 space-y-3">
        <div className="relative max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filtrera, t.ex. matte, MA eller en lärarkod"
            className="block h-10 w-full rounded-lg border-0 bg-white dark:bg-slate-950/40 pl-9 pr-9 text-sm text-slate-900 dark:text-slate-100 shadow-sm ring-1 ring-inset ring-slate-300 dark:ring-slate-700 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:ring-2 focus:ring-inset focus:ring-accent-500"
          />
          {query && (
            <button type="button" onClick={() => setQuery("")} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600" aria-label="Rensa filter">
              <X className="size-4" />
            </button>
          )}
        </div>
        {present.length > 1 && (
          <div className="flex flex-wrap gap-2">
            {present.map((c) => {
              const s = CATEGORY_STYLES[c];
              const on = cats.has(c);
              return (
                <button
                  key={c}
                  type="button"
                  onClick={() => toggle(c)}
                  aria-pressed={on}
                  className={cn("flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ring-1 transition", on ? s.chipActive : s.chip)}
                >
                  {!on && <span className={cn("size-2 rounded-full", s.bar)} />}
                  {s.label}
                </button>
              );
            })}
            {cats.size > 0 && (
              <button type="button" onClick={() => setCats(new Set())} className="px-2 text-xs font-medium text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200">
                Visa alla
              </button>
            )}
          </div>
        )}
      </div>

      {visible.length === 0 ? (
        <p className="text-sm text-slate-500 dark:text-slate-400">Inga lektioner matchar filtret.</p>
      ) : (
        <div className={cn("grid gap-3", days.length > 5 ? "md:grid-cols-7" : "md:grid-cols-5")}>
          {days.map((d) => (
            <div key={d} className="rounded-2xl bg-slate-50 dark:bg-slate-800/40 p-2.5 ring-1 ring-slate-200 dark:ring-slate-800">
              <div className="mb-2 px-1 text-sm font-semibold text-slate-700 dark:text-slate-300">{WEEKDAYS[d - 1]}</div>
              <div className="space-y-2">
                {groupsFor(d).map(([start, group]) =>
                  group.length === 1 ? (
                    <SingleCard key={group[0].id} lesson={group[0]} className={className} />
                  ) : (
                    <GroupCard key={`${d}-${start}-${group.map((g) => g.id).join()}`} lessons={group} className={className} />
                  ),
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
