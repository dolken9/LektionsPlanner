import "server-only";
import { getAttachments, getLesson, type LessonWithRefs } from "@/lib/data";
import { LONG_LINK_SECONDS, LESSON_SECTIONS, sectionOf, type AttachmentView, type LessonSection } from "@/lib/attachments";
import { LESSON_STATUS, type CentralContentRef, type CriteriaRef } from "@/lib/constants";
import { formatTime, formatWeekday, isoWeek } from "@/lib/dates";
import { classesLabel, subjectLabel } from "@/lib/print-helpers";
import type { LessonExportOption } from "@/lib/lesson-export-options";

export { LESSON_EXPORT_OPTIONS, parseExportOptions, type LessonExportOption } from "@/lib/lesson-export-options";

export type ExportFile = { name: string; size: number; url: string | null; downloadUrl: string | null };
export type ExportField = { key: LessonSection | "reflection"; title: string; text: string | null; files: ExportFile[] };

/** Allt som behövs för att göra en lektion till PDF, Word eller mejl, i samma ordning som A4-utskriften. */
export type LessonExport = {
  id: string;
  title: string;
  kicker: string;
  meta: string[];
  areaLine: string | null;
  /** Mål och genomförande (stora avsnitt). */
  main: ExportField[];
  /** Material, läxa, anteckningar, reflektion (i två spalter). */
  fields: ExportField[];
  centralContent: { section: string; items: string[] }[];
  criteria: { levels: { level: string; text: string }[] }[];
  areaFiles: ExportFile[];
  substituteLines: boolean;
  showFiles: boolean;
  fileName: string;
  printedAt: string;
};

function toFile(f: AttachmentView): ExportFile {
  const dl = f.url ? `${f.url}${f.url.includes("?") ? "&" : "?"}download=${encodeURIComponent(f.name)}` : null;
  return { name: f.name, size: f.sizeBytes, url: f.url, downloadUrl: dl };
}

/** Tar bort HTML-taggar från Skolverkets texter. */
export function plainText(html: string) {
  return html
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|li|h\d)>/gi, "\n")
    .replace(/<li[^>]*>/gi, "• ")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/** Ett filnamn utan konstiga tecken, t.ex. "Lektion 2026-12-10 Fotosyntes". */
export function exportFileName(lesson: Pick<LessonWithRefs, "title" | "lesson_date">) {
  const title = lesson.title.replace(/[\\/:*?"<>|\n\r\t]+/g, " ").replace(/\s+/g, " ").trim().slice(0, 80);
  return `Lektion ${lesson.lesson_date} ${title}`.trim();
}

export async function getLessonExport(id: string, options: LessonExportOption[]): Promise<LessonExport | null> {
  const lesson = await getLesson(id);
  if (!lesson) return null;
  const on = (k: LessonExportOption) => options.includes(k);
  // Länkarna gäller ett år så att de går att klicka på i en PDF eller ett mejl långt efteråt.
  const [files, areaFiles] = await Promise.all([
    getAttachments({ kind: "lesson", id }, LONG_LINK_SECONDS),
    lesson.area ? getAttachments({ kind: "area", id: lesson.area.id }, LONG_LINK_SECONDS) : Promise.resolve([]),
  ]);
  const filesIn = (s: LessonSection) => (on("filer") ? files.filter((f) => sectionOf(f) === s).map(toFile) : []);
  const field = (key: LessonSection, text: string | null): ExportField => ({ key, title: LESSON_SECTIONS[key], text, files: filesIn(key) });

  const year = lesson.lesson_date.slice(0, 4);
  const time = lesson.start_time ? `${formatTime(lesson.start_time)}${lesson.duration_minutes ? ` (${lesson.duration_minutes} min)` : ""}` : null;
  const status = lesson.status !== "planerad" ? LESSON_STATUS[lesson.status as keyof typeof LESSON_STATUS]?.label : null;

  const cc = (Array.isArray(lesson.central_content) ? lesson.central_content : []) as unknown as CentralContentRef[];
  const cr = (Array.isArray(lesson.grading_criteria) ? lesson.grading_criteria : []) as unknown as CriteriaRef[];
  const sections = new Map<string, string[]>();
  for (const c of cc) sections.set(c.section, [...(sections.get(c.section) ?? []), c.text]);

  const fields: ExportField[] = [field("materials", lesson.materials), field("homework", lesson.homework)];
  if (on("anteckningar")) fields.push(field("notes", lesson.notes));
  if (on("reflektion")) fields.push({ key: "reflection", title: "Reflektion", text: lesson.reflection, files: [] });

  return {
    id: lesson.id,
    title: lesson.title,
    kicker: `Lektion · vecka ${isoWeek(lesson.lesson_date)}`,
    meta: [`${formatWeekday(lesson.lesson_date)} ${year}`, time, subjectLabel(lesson.subject), classesLabel(lesson.classes)].filter(
      (x): x is string => !!x,
    ),
    areaLine: lesson.area ? `Del av områdesplaneringen ${lesson.area.title}${status ? ` · ${status}` : ""}` : status,
    main: [field("goals", lesson.goals), field("content", lesson.content)],
    fields: fields.filter((f) => f.text || f.files.length),
    centralContent: on("kursplan") ? [...sections.entries()].map(([section, items]) => ({ section, items })) : [],
    criteria: on("kursplan")
      ? cr.map((c) => ({
          levels: (["E", "C", "A"] as const).filter((k) => c[k]).map((k) => ({ level: k, text: plainText(c[k] ?? "") })),
        }))
      : [],
    areaFiles: on("filer") ? areaFiles.map(toFile) : [],
    substituteLines: on("vikarie"),
    showFiles: on("filer"),
    fileName: exportFileName(lesson),
    printedAt: new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Stockholm" }),
  };
}

export { LESSON_SECTIONS };
