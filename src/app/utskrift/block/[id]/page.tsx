import { LONG_LINK_SECONDS } from "@/lib/attachments";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getAreas, getAttachments, getBlock, getLessons } from "@/lib/data";
import { formatRange, formatShort, isoWeek, termOf } from "@/lib/dates";
import { AREA_STATUS } from "@/lib/constants";
import { classesLabel, gradeLabel, subjectLabel } from "@/lib/print-helpers";
import { PrintShell } from "@/components/print";
import { PrintFields, PrintFiles, PrintFooter, PrintHeader, PrintSection, PrintSyllabus, PrintText } from "@/components/print-parts";

export const metadata: Metadata = { title: "Skriv ut block" };

export default async function PrintBlockPage({ params }: PageProps<"/utskrift/block/[id]">) {
  const { id } = await params;
  const [block, allAreas, files] = await Promise.all([getBlock(id), getAreas({ blockId: id }), getAttachments({ kind: "block", id }, LONG_LINK_SECONDS)]);
  if (!block) notFound();
  const lessons = allAreas.length ? await getLessons() : [];
  const byArea = new Map<string, typeof lessons>();
  for (const l of lessons) if (l.area_plan_id) byArea.set(l.area_plan_id, [...(byArea.get(l.area_plan_id) ?? []), l]);
  const terms = [...new Set([termOf(block.start_date).label, termOf(block.end_date).label])].join(" – ");

  return (
    <PrintShell
      title="Blockplanering"
      backHref={`/block/${block.id}`}
      options={[
        { key: "detaljer", label: "Områdenas mål och bedömning" },
        { key: "lektioner", label: "Lektioner", on: false },
        { key: "kursplan", label: "Kursplanekoppling", on: false },
        ...(files.length ? [{ key: "filer", label: "Fillista", on: false }] : []),
      ]}
    >
      <PrintHeader
        kicker="Blockplanering"
        title={block.title}
        meta={[formatRange(block.start_date, block.end_date), terms, subjectLabel(block.subject), gradeLabel(block.grade)]}
      />
      {block.description && (
        <PrintSection title="Beskrivning"><PrintText text={block.description} /></PrintSection>
      )}
      <PrintFiles files={files} />

      <PrintSection title={`Områdesplaneringar (${allAreas.length})`} className="break-inside-auto">
        {allAreas.length === 0 ? (
          <p className="text-sm text-slate-400">Inga områdesplaneringar i blocket.</p>
        ) : (
          <ol className="space-y-5">
            {allAreas.map((a, i) => {
              const areaLessons = byArea.get(a.id) ?? [];
              return (
                <li key={a.id} className="break-inside-avoid border-l-4 border-slate-300 pl-4">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-4">
                    <h3 className="text-base font-bold">{i + 1}. {a.title}</h3>
                    <span className="text-xs text-slate-500">
                      {formatRange(a.start_date, a.end_date)} · v. {isoWeek(a.start_date)}–{isoWeek(a.end_date)}
                    </span>
                  </div>
                  <p className="mb-1.5 text-xs text-slate-500">
                    {[subjectLabel(a.subject), classesLabel(a.classes), AREA_STATUS[a.status as keyof typeof AREA_STATUS]?.label].filter(Boolean).join(" · ")}
                  </p>
                  {a.description && <p className="mb-2 whitespace-pre-wrap text-sm leading-relaxed">{a.description}</p>}
                  <PrintFields opt="detaljer" fields={[{ title: "Mål", text: a.goals }, { title: "Bedömning", text: a.assessment }]} />
                  <div className="mt-2"><PrintSyllabus content={a.central_content} criteria={a.grading_criteria} /></div>
                  {areaLessons.length > 0 && (
                    <div data-opt="lektioner" className="mt-2">
                      <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Lektioner</div>
                      <ul className="text-sm">
                        {areaLessons.map((l) => (
                          <li key={l.id} className="flex gap-3">
                            <span className="w-16 shrink-0 tabular-nums text-slate-500">{formatShort(l.lesson_date)}</span>
                            <span>{l.title}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </li>
              );
            })}
          </ol>
        )}
      </PrintSection>
      <PrintFooter />
    </PrintShell>
  );
}
