import { color, gradeLabel } from "@/lib/constants";
import { cn } from "@/components/ui";

type SubjectLike = { name: string; grade_span: string; color: string } | null | undefined;

export function SubjectTag({ subject, className }: { subject: SubjectLike; className?: string }) {
  if (!subject) return null;
  const c = color(subject.color);
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset", c.soft, className)}>
      <span className={cn("size-1.5 rounded-full", c.dot)} />
      {subject.name} {subject.grade_span.replace("-", "–")}
    </span>
  );
}

export function ClassTags({ classes, className }: { classes: { id: string; name: string }[] | null | undefined; className?: string }) {
  if (!classes?.length) return null;
  return (
    <span className={cn("inline-flex flex-wrap items-center gap-1", className)}>
      {classes.map((c) => (
        <span key={c.id} className="inline-flex rounded-md bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 text-xs font-semibold text-slate-700 dark:text-slate-300">
          {c.name}
        </span>
      ))}
    </span>
  );
}

export function GradeTag({ grade }: { grade: number | null }) {
  const l = gradeLabel(grade);
  if (!l) return null;
  return <span className="inline-flex rounded-full bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-xs font-medium text-slate-600 dark:text-slate-400">{l}</span>;
}

export function ColorDot({ colorKey, className }: { colorKey: string; className?: string }) {
  return <span className={cn("inline-block size-2.5 rounded-full", color(colorKey).dot, className)} />;
}

/** Visar text med radbrytningar bevarade. */
export function Prose({ text, empty = "—" }: { text: string | null | undefined; empty?: string }) {
  if (!text) return <p className="text-sm text-slate-400 dark:text-slate-500">{empty}</p>;
  return <p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-700 dark:text-slate-300">{text}</p>;
}
