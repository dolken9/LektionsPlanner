/** Hjälpfunktioner för bifogade filer (används både på servern och i webbläsaren). */

export const ATTACHMENT_BUCKET = "attachments";
/** Samma gräns som Storage-hinken (50 MB). */
export const MAX_ATTACHMENT_BYTES = 50 * 1024 * 1024;
export const MAX_FILES_PER_UPLOAD = 20;

export type AttachmentParent = { kind: "block" | "area" | "lesson"; id: string };

export const PARENT_COLUMN = { block: "block_id", area: "area_plan_id", lesson: "lesson_id" } as const;

/** Rutorna i en lektion som kan ha egna filer. Filer utan ruta visas under Material. */
export const LESSON_SECTIONS = {
  goals: "Lektionens mål",
  content: "Genomförande",
  materials: "Material",
  homework: "Läxa",
  notes: "Anteckningar",
} as const;
export type LessonSection = keyof typeof LESSON_SECTIONS;

export function isLessonSection(v: unknown): v is LessonSection {
  return typeof v === "string" && v in LESSON_SECTIONS;
}

/** Rutorna där man kan bifoga filer. */
export const FILE_SECTIONS = ["materials", "homework"] as const satisfies readonly LessonSection[];
export type FileSection = (typeof FILE_SECTIONS)[number];

/** Vilken ruta en fil visas i: Läxa, annars Material (även äldre filer och filer från andra rutor). */
export function sectionOf(f: { section?: string | null }): FileSection {
  return f.section === "homework" ? "homework" : "materials";
}

/** Länkar i utskrift, PDF och mejl ska fungera länge efteråt (ett år). */
export const LONG_LINK_SECONDS = 60 * 60 * 24 * 365;

/** En fil som visas i appen, med en tidsbegränsad länk. */
export type AttachmentView = {
  id: string;
  name: string;
  mimeType: string | null;
  sizeBytes: number;
  createdAt: string;
  url: string | null;
  /** Rutan i lektionen som filen hör till (null för äldre filer och filer i block och områden). */
  section?: string | null;
};

/** Länk som laddar ner filen i stället för att öppna den. */
export function downloadUrl(f: Pick<AttachmentView, "url" | "name">) {
  if (!f.url) return null;
  return `${f.url}${f.url.includes("?") ? "&" : "?"}download=${encodeURIComponent(f.name)}`;
}

export type PreviewKind = "image" | "pdf" | "video" | "audio" | "text" | "office" | "none";

const OFFICE_EXT = ["doc", "docx", "ppt", "pptx", "pps", "ppsx", "xls", "xlsx", "odt", "odp", "ods"];
const TEXT_EXT = ["txt", "md", "csv", "json"];

export function extension(name: string) {
  const i = name.lastIndexOf(".");
  return i > 0 ? name.slice(i + 1).toLowerCase() : "";
}

export function previewKind(name: string, mime: string | null): PreviewKind {
  const m = (mime ?? "").toLowerCase();
  const ext = extension(name);
  if (m.startsWith("image/") && m !== "image/tiff") return "image";
  if (m === "application/pdf" || ext === "pdf") return "pdf";
  if (m.startsWith("video/")) return "video";
  if (m.startsWith("audio/")) return "audio";
  if (OFFICE_EXT.includes(ext)) return "office";
  if (m.startsWith("text/") || TEXT_EXT.includes(ext)) return "text";
  return "none";
}

export function formatBytes(n: number) {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${Math.round(n / 1024)} kB`;
  return `${(n / (1024 * 1024)).toFixed(n < 10 * 1024 * 1024 ? 1 : 0).replace(".", ",")} MB`;
}

/** Gör ett filnamn säkert som sökväg i Storage (å/ä/ö blir a/a/o, mellanslag blir bindestreck). */
export function safeStorageName(name: string) {
  const cleaned = name
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^A-Za-z0-9._-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^[-.]+|-+$/g, "");
  return (cleaned || "fil").slice(-120);
}
