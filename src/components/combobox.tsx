"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { Check, ChevronsUpDown, Search } from "lucide-react";
import { cn } from "@/components/ui";

export type ComboOption = { value: string; label: string; hint?: string };

/**
 * Sökbar rullgardinslista i appens stil. Ersätter <select> där listan är lång
 * (skolor, klasser). Skickar värdet i formulär via `name`.
 */
export function Combobox({
  options,
  value,
  onChange,
  name,
  placeholder = "Välj…",
  searchPlaceholder = "Sök…",
  emptyText = "Inga träffar",
  disabled,
  id,
  className,
  searchable = true,
  size = "md",
  freeText,
}: {
  options: ComboOption[];
  value: string;
  onChange: (value: string) => void;
  name?: string;
  placeholder?: string;
  searchPlaceholder?: string;
  emptyText?: string;
  disabled?: boolean;
  id?: string;
  className?: string;
  searchable?: boolean;
  size?: "sm" | "md";
  /** Låter användaren välja det hen skrivit i sökrutan när inget alternativ passar. */
  freeText?: { label: (query: string) => string; value: (query: string) => string | null };
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const listId = useId();

  const selected = options.find((o) => o.value === value) ?? (freeText && value ? { value, label: value } : undefined);
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    const hits = options.filter((o) => o.label.toLowerCase().includes(q) || o.hint?.toLowerCase().includes(q));
    const custom = freeText?.value(query.trim());
    if (custom && !hits.some((o) => o.value === custom)) hits.push({ value: custom, label: freeText!.label(query.trim()) });
    return hits;
  }, [options, query, freeText]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [open]);

  useEffect(() => {
    listRef.current?.querySelector<HTMLElement>(`[data-index="${active}"]`)?.scrollIntoView({ block: "nearest" });
  }, [active]);

  function openList() {
    if (disabled) return;
    setQuery("");
    setActive(Math.max(0, options.findIndex((o) => o.value === value)));
    setOpen(true);
    setTimeout(() => searchRef.current?.focus(), 0);
  }

  function choose(o: ComboOption) {
    onChange(o.value);
    setOpen(false);
  }

  function onKeyDown(e: React.KeyboardEvent) {
    if (!open) {
      if (e.key === "ArrowDown" || e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        openList();
      }
      return;
    }
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((a) => Math.min(filtered.length - 1, a + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => Math.max(0, a - 1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      const o = filtered[active];
      if (o) choose(o);
    } else if (e.key === "Escape") {
      e.preventDefault();
      setOpen(false);
    }
  }

  return (
    <div ref={rootRef} className={cn("relative", className)} onKeyDown={onKeyDown}>
      {name && <input type="hidden" name={name} value={value} />}
      <button
        id={id}
        type="button"
        disabled={disabled}
        onClick={() => (open ? setOpen(false) : openList())}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        className={cn(
          "flex w-full items-center justify-between gap-2 rounded-lg bg-white dark:bg-slate-950/40 text-left shadow-sm ring-1 ring-inset transition",
          size === "sm" ? "h-8 px-2.5 text-xs" : "h-10 px-3 text-sm",
          open ? "ring-2 ring-indigo-500" : "ring-slate-300 dark:ring-slate-700 hover:ring-slate-400 dark:hover:ring-slate-600",
          disabled && "cursor-not-allowed opacity-60",
        )}
      >
        <span className={cn("truncate", selected ? "text-slate-900 dark:text-slate-100" : "text-slate-400 dark:text-slate-500")}>
          {selected?.label ?? placeholder}
        </span>
        <ChevronsUpDown className="size-4 shrink-0 text-slate-400" />
      </button>

      {open && (
        <div className="absolute z-30 mt-1.5 w-full min-w-56 overflow-hidden rounded-xl bg-white dark:bg-slate-900 shadow-lg ring-1 ring-slate-200 dark:ring-slate-700">
          {searchable && (
            <div className="flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 px-3">
              <Search className="size-4 shrink-0 text-slate-400" />
              <input
                ref={searchRef}
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setActive(0);
                }}
                placeholder={searchPlaceholder}
                className="h-10 w-full bg-transparent text-sm text-slate-900 dark:text-slate-100 outline-none placeholder:text-slate-400 dark:placeholder:text-slate-500"
                aria-controls={listId}
                aria-autocomplete="list"
              />
            </div>
          )}
          <ul ref={listRef} id={listId} role="listbox" className="max-h-72 overflow-y-auto p-1">
            {filtered.length === 0 && <li className="px-3 py-2 text-sm text-slate-500 dark:text-slate-400">{emptyText}</li>}
            {filtered.map((o, i) => {
              const isSelected = o.value === value;
              return (
                <li
                  key={`${o.value}|${o.label}`}
                  role="option"
                  aria-selected={isSelected}
                  data-index={i}
                  onMouseEnter={() => setActive(i)}
                  onClick={() => choose(o)}
                  className={cn(
                    "flex cursor-pointer items-center justify-between gap-2 rounded-lg px-3 py-2 text-sm",
                    i === active ? "bg-indigo-50 dark:bg-indigo-500/15 text-indigo-900 dark:text-indigo-100" : "text-slate-700 dark:text-slate-200",
                  )}
                >
                  <span className="min-w-0">
                    <span className="block truncate">{o.label}</span>
                    {o.hint && <span className="block truncate text-xs text-slate-500 dark:text-slate-400">{o.hint}</span>}
                  </span>
                  {isSelected && <Check className="size-4 shrink-0 text-indigo-600 dark:text-indigo-400" />}
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}
