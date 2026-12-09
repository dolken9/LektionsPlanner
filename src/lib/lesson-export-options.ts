/** Vad som kan tas med när en lektion skrivs ut, laddas ner eller mejlas (samma val som på utskriften). */
export const LESSON_EXPORT_OPTIONS = [
  { key: "kursplan", label: "Kursplanekoppling", on: true },
  { key: "anteckningar", label: "Anteckningar", on: false },
  { key: "reflektion", label: "Reflektion", on: false },
  { key: "filer", label: "Filer", on: true },
  { key: "vikarie", label: "Rader för vikarien", on: false },
] as const;

export type LessonExportOption = (typeof LESSON_EXPORT_OPTIONS)[number]["key"];

export const DEFAULT_EXPORT_OPTIONS: LessonExportOption[] = LESSON_EXPORT_OPTIONS.filter((o) => o.on).map((o) => o.key);

/** Läser valen från t.ex. `?med=kursplan,filer`. Utan värde används standardvalet. */
export function parseExportOptions(raw: string | null | undefined): LessonExportOption[] {
  if (raw == null) return DEFAULT_EXPORT_OPTIONS;
  const keys = LESSON_EXPORT_OPTIONS.map((o) => o.key) as string[];
  return raw.split(",").filter((k): k is LessonExportOption => keys.includes(k));
}
