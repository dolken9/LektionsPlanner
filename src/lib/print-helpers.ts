import { gradeLabel } from "@/lib/constants";

export function subjectLabel(s: { name: string; grade_span: string } | null | undefined) {
  return s ? `${s.name} ${s.grade_span.replace("-", "–")}` : null;
}
export function classesLabel(c: { name: string }[] | null | undefined) {
  return c?.length ? c.map((x) => x.name).join(", ") : null;
}
export { gradeLabel };
