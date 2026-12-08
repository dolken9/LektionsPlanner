import "server-only";
import type { GradeSpan } from "@/lib/constants";

const BASE = process.env.SKOLVERKET_API_URL ?? "https://api.skolverket.se/syllabus/v1";

type RawEntry = { text: string; year?: string; gradeStep?: string };
type RawSubject = {
  name: string;
  code: string;
  description?: string;
  purpose?: string;
  centralContents?: RawEntry[];
  knowledgeRequirements?: RawEntry[];
  gradeScale?: string;
  startDate?: string;
  modifiedDate?: string;
  version?: number;
};

export type ContentSection = { heading: string; items: string[] };
export type CentralContentYear = { year: string; title: string; sections: ContentSection[] };
export type CriteriaYear = {
  year: string;
  /** Betyg (E, D, C, B, A) eller "G" för godtagbara kunskaper (åk 3). */
  grades: { grade: string; title: string; paragraphs: string[] }[];
};
export type Syllabus = {
  code: string;
  name: string;
  purposeHtml: string;
  descriptionHtml: string;
  centralContents: CentralContentYear[];
  criteria: CriteriaYear[];
  modifiedDate?: string;
  version?: number;
};

const ENTITIES: Record<string, string> = {
  "&nbsp;": " ", "&amp;": "&", "&lt;": "<", "&gt;": ">", "&quot;": '"', "&#39;": "'", "&ndash;": "–", "&mdash;": "—",
};

function decode(s: string) {
  return s
    .replace(/&[a-z#0-9]+;/gi, (m) => ENTITIES[m] ?? m)
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)));
}

/** Tar bort alla taggar och ger ren text. */
export function stripTags(html: string) {
  return decode(html.replace(/<br\s*\/?>/gi, " ").replace(/<[^>]+>/g, "")).replace(/\s+/g, " ").trim();
}

/**
 * Gör om Skolverkets HTML till en säker delmängd: all text escapas och bara
 * enkla taggar utan attribut släpps igenom.
 */
export function safeHtml(html: string) {
  const allowed = ["p", "strong", "em", "b", "i", "ul", "ol", "li", "h3", "h4", "h5", "br"];
  const escaped = decode(html)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
  return escaped.replace(/&lt;(\/?)([a-z0-9]+)\b[\s\S]*?&gt;/gi, (_m, close: string, tag: string) => {
    const t = tag.toLowerCase();
    if (!allowed.includes(t)) return "";
    if (t === "br") return "<br>";
    return `<${close}${t}>`;
  });
}

function parseCentralContent(entry: RawEntry): CentralContentYear {
  const html = entry.text ?? "";
  const title = stripTags(html.match(/<h3[^>]*>([\s\S]*?)<\/h3>/i)?.[1] ?? `Årskurs ${entry.year ?? ""}`);
  const sections: ContentSection[] = [];
  const parts = html.split(/<h4[^>]*>/i).slice(1);
  for (const part of parts) {
    const [headingHtml, rest = ""] = part.split(/<\/h4>/i);
    const items = [...rest.matchAll(/<li[^>]*>([\s\S]*?)<\/li>/gi)].map((m) => stripTags(m[1])).filter(Boolean);
    sections.push({ heading: stripTags(headingHtml), items });
  }
  if (sections.length === 0) {
    const items = [...html.matchAll(/<li[^>]*>([\s\S]*?)<\/li>/gi)].map((m) => stripTags(m[1])).filter(Boolean);
    if (items.length) sections.push({ heading: "Centralt innehåll", items });
  }
  return { year: entry.year ?? "", title, sections };
}

function parseCriteria(entries: RawEntry[]): CriteriaYear[] {
  const byYear = new Map<string, CriteriaYear>();
  for (const e of entries) {
    const year = e.year ?? "";
    if (!byYear.has(year)) byYear.set(year, { year, grades: [] });
    const html = e.text ?? "";
    const title = stripTags(html.match(/<h3[^>]*>([\s\S]*?)<\/h3>/i)?.[1] ?? "");
    const paragraphs = [...html.matchAll(/<p[^>]*>([\s\S]*?)<\/p>/gi)]
      .map((m) => safeHtml(m[1]).trim())
      .filter((p) => stripTags(p).length > 0);
    byYear.get(year)!.grades.push({ grade: e.gradeStep ?? "G", title, paragraphs });
  }
  const order = ["G", "E", "D", "C", "B", "A"];
  return [...byYear.values()]
    .map((y) => ({ ...y, grades: y.grades.sort((a, b) => order.indexOf(a.grade) - order.indexOf(b.grade)) }))
    .sort((a, b) => Number(a.year) - Number(b.year));
}

export async function fetchSyllabus(code: string): Promise<Syllabus | null> {
  if (!/^[A-Z0-9]{5,20}$/.test(code)) return null;
  try {
    const res = await fetch(`${BASE}/subjects/${code}`, {
      headers: { Accept: "application/json" },
      next: { revalidate: 60 * 60 * 24 },
    });
    if (!res.ok) return null;
    const json = (await res.json()) as { subject?: RawSubject };
    const s = json.subject;
    if (!s) return null;
    return {
      code: s.code,
      name: s.name,
      purposeHtml: safeHtml(s.purpose ?? ""),
      descriptionHtml: safeHtml(s.description ?? ""),
      centralContents: (s.centralContents ?? []).map(parseCentralContent),
      criteria: parseCriteria(s.knowledgeRequirements ?? []),
      modifiedDate: s.modifiedDate,
      version: s.version,
    };
  } catch {
    return null;
  }
}

/** Matchar ett årskursspann ("7-9") mot Skolverkets årsangivelser ("7-9", "9", "6"...). */
export function yearMatchesSpan(year: string, span: GradeSpan | null) {
  if (!span) return true;
  const [lo, hi] = span === "F-3" ? [0, 3] : span === "4-6" ? [4, 6] : [7, 9];
  const nums = year.split(/[-–]/).map((n) => Number(n.trim())).filter((n) => !Number.isNaN(n));
  if (nums.length === 0) return true;
  const a = nums[0];
  const b = nums[nums.length - 1];
  return a <= hi && b >= lo;
}
