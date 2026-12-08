/** Microsoft-inloggning är avstängd tills vidare. Sätt NEXT_PUBLIC_ENABLE_MICROSOFT_LOGIN=true för att visa knappen. */
export const MICROSOFT_LOGIN_ENABLED = process.env.NEXT_PUBLIC_ENABLE_MICROSOFT_LOGIN === "true";

export const GRADE_SPANS = ["F-3", "4-6", "7-9"] as const;
export type GradeSpan = (typeof GRADE_SPANS)[number];

export const GRADE_SPAN_LABELS: Record<GradeSpan, string> = {
  "F-3": "Lågstadiet (F–3)",
  "4-6": "Mellanstadiet (4–6)",
  "7-9": "Högstadiet (7–9)",
};

export const GRADES_BY_SPAN: Record<GradeSpan, number[]> = {
  "F-3": [0, 1, 2, 3],
  "4-6": [4, 5, 6],
  "7-9": [7, 8, 9],
};

export function gradeLabel(grade: number | null | undefined) {
  if (grade === null || grade === undefined) return null;
  return grade === 0 ? "Förskoleklass" : `Åk ${grade}`;
}

export function spanForGrade(grade: number | null | undefined): GradeSpan | null {
  if (grade === null || grade === undefined) return null;
  if (grade <= 3) return "F-3";
  if (grade <= 6) return "4-6";
  return "7-9";
}

/** Grundskolans ämnen enligt Skolverkets Syllabus API (skolform GR). */
export const SKOLVERKET_SUBJECTS: { code: string; name: string }[] = [
  { code: "GRGRBIL01", name: "Bild" },
  { code: "GRGRBIO01", name: "Biologi" },
  { code: "GRGRDAN01", name: "Dans" },
  { code: "GRGRENG01", name: "Engelska" },
  { code: "GRGRFYS01", name: "Fysik" },
  { code: "GRGRGEO01", name: "Geografi" },
  { code: "GRGRHIS01", name: "Historia" },
  { code: "GRGRHKK01", name: "Hem- och konsumentkunskap" },
  { code: "GRGRIDR01", name: "Idrott och hälsa" },
  { code: "GRGRJUD01", name: "Judiska studier" },
  { code: "GRGRKEM01", name: "Kemi" },
  { code: "GRGRMAT01", name: "Matematik" },
  { code: "GRGRMOD01", name: "Modersmål" },
  { code: "GRGRMSP01", name: "Moderna språk" },
  { code: "GRGRMUS01", name: "Musik" },
  { code: "GRGRREL01", name: "Religionskunskap" },
  { code: "GRGRSAM01", name: "Samhällskunskap" },
  { code: "GRSMSMI01", name: "Samiska" },
  { code: "GRGRSLJ01", name: "Slöjd" },
  { code: "GRGRSVE01", name: "Svenska" },
  { code: "GRGRSVA01", name: "Svenska som andraspråk" },
  { code: "GRGRTEK01", name: "Teknik" },
  { code: "GRGRTSP01", name: "Teckenspråk för hörande" },
];

/** Färger för ämnen och block. Fullständiga klassnamn så att Tailwind hittar dem. */
export const COLORS = {
  indigo: { dot: "bg-indigo-500", soft: "bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 ring-indigo-200 dark:ring-indigo-500/30", bar: "bg-indigo-500", border: "border-indigo-500", label: "Indigo" },
  sky: { dot: "bg-sky-500", soft: "bg-sky-50 dark:bg-sky-500/15 text-sky-700 dark:text-sky-300 ring-sky-200 dark:ring-sky-500/30", bar: "bg-sky-500", border: "border-sky-500", label: "Himmel" },
  emerald: { dot: "bg-emerald-500", soft: "bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 ring-emerald-200 dark:ring-emerald-500/30", bar: "bg-emerald-500", border: "border-emerald-500", label: "Grön" },
  amber: { dot: "bg-amber-500", soft: "bg-amber-50 dark:bg-amber-500/15 text-amber-800 dark:text-amber-200 ring-amber-200 dark:ring-amber-500/30", bar: "bg-amber-500", border: "border-amber-500", label: "Bärnsten" },
  rose: { dot: "bg-rose-500", soft: "bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300 ring-rose-200 dark:ring-rose-500/30", bar: "bg-rose-500", border: "border-rose-500", label: "Rosa" },
  violet: { dot: "bg-violet-500", soft: "bg-violet-50 dark:bg-violet-500/15 text-violet-700 dark:text-violet-300 ring-violet-200 dark:ring-violet-500/30", bar: "bg-violet-500", border: "border-violet-500", label: "Lila" },
  teal: { dot: "bg-teal-500", soft: "bg-teal-50 dark:bg-teal-500/15 text-teal-700 dark:text-teal-300 ring-teal-200 dark:ring-teal-500/30", bar: "bg-teal-500", border: "border-teal-500", label: "Turkos" },
  orange: { dot: "bg-orange-500", soft: "bg-orange-50 dark:bg-orange-500/15 text-orange-700 dark:text-orange-300 ring-orange-200 dark:ring-orange-500/30", bar: "bg-orange-500", border: "border-orange-500", label: "Orange" },
  slate: { dot: "bg-slate-500", soft: "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 ring-slate-200 dark:ring-slate-800", bar: "bg-slate-500", border: "border-slate-500 dark:border-slate-400", label: "Grå" },
} as const;
export type ColorKey = keyof typeof COLORS;
export const COLOR_KEYS = Object.keys(COLORS) as ColorKey[];

export function color(key: string | null | undefined) {
  return COLORS[(key as ColorKey) ?? "slate"] ?? COLORS.slate;
}

export const AREA_STATUS = {
  planerad: { label: "Planerad", cls: "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300" },
  pagaende: { label: "Pågående", cls: "bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300" },
  klar: { label: "Avslutad", cls: "bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300" },
} as const;

export const LESSON_STATUS = {
  planerad: { label: "Planerad", cls: "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300" },
  genomford: { label: "Genomförd", cls: "bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300" },
  installd: { label: "Inställd", cls: "bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300" },
} as const;

/** Kopplat centralt innehåll från kursplanen. */
export type CentralContentRef = { section: string; text: string };
/** Kopplad förmåga ur betygskriterierna (samma stycke för E, C och A). */
export type CriteriaRef = { year: string; index: number; E?: string; C?: string; A?: string };
