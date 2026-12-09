// Delas mellan server och webbläsare (inga hemligheter här).

/** Typer av planeringar som kan delas, och hur de skrivs i adressen. */
export type PlanningType = "block" | "area" | "lesson";
export const TYPE_SLUG: Record<PlanningType, string> = { block: "block", area: "omrade", lesson: "lektion" };
export const SLUG_TYPE: Record<string, PlanningType> = { block: "block", omrade: "area", lektion: "lesson" };
export const TYPE_LABEL: Record<PlanningType, string> = { block: "Blockplanering", area: "Områdesplanering", lesson: "Lektion" };
export const OWN_HREF: Record<PlanningType, string> = { block: "/block", area: "/omraden", lesson: "/lektioner" };

export function sharedHref(type: string, id: string) {
  return `/delat/${TYPE_SLUG[type as PlanningType] ?? type}/${id}`;
}

export function initials(name: string) {
  return name.split(/\s+/).map((p) => p[0]).filter(Boolean).slice(0, 2).join("").toUpperCase() || "?";
}
