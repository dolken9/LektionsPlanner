import { LONG_LINK_SECONDS } from "@/lib/attachments";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getArea, getAttachments, getLessons } from "@/lib/data";
import { formatRange, formatTime, formatWeekday, isoWeek } from "@/lib/dates";
import { AREA_STATUS, LESSON_STATUS } from "@/lib/constants";
import { classesLabel, gradeLabel, subjectLabel } from "@/lib/print-helpers";
import { PrintShell } from "@/components/print";
import { PrintFields, PrintFiles, PrintFooter, PrintHeader, PrintSection, PrintSyllabus } from "@/components/print-parts";

export const metadata: Metadata = { title: "Skriv ut områdesplanering" };

export default async function PrintAreaPage({ params }: PageProps<"/utskrift/omrade/[id]">) {
  const { id } = await params;
  const [area, lessons, files] = await Promise.all([getArea(id), getLessons({ areaId: id }), getAttachments({ kind: "area", id }, LONG_LINK_SECONDS)]);
  if (!area) notFound();

  return (
    <PrintShell
      title="Områdesplanering"
      backHref={`/omraden/${area.id}`}
      options={[
        { key: "lektioner", label: "Lektionslista" },
        { key: "lektionsinnehall", label: "Lektionernas innehåll", on: false },
        { key: "kursplan", label: "Kursplanekoppling" },
        { key: "filer", label: "Fillista" },
      ]}
    >
      <PrintHeader
        kicker={`Områdesplanering${area.block ? ` · ${area.block.title}` : ""}`}
        title={area.title}
        meta={[
          formatRange(area.start_date, area.end_date),
          `v. ${isoWeek(area.start_date)}–${isoWeek(area.end_date)}`,
          subjectLabel(area.subject),
          gradeLabel(area.grade),
          classesLabel(area.classes),
          AREA_STATUS[area.status as keyof typeof AREA_STATUS]?.label,
        ]}
      />
      <div className="mb-6">
        <PrintFields
          fields={[
            { title: "Beskrivning", text: area.description },
            { title: "Mål", text: area.goals },
            { title: "Bedömning", text: area.assessment },
          ]}
        />
      </div>
      <PrintSyllabus content={area.central_content} criteria={area.grading_criteria} />

      {lessons.length > 0 && (
        <PrintSection title={`Lektioner (${lessons.length})`} opt="lektioner" className="break-inside-auto">
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-400 text-left text-[11px] uppercase tracking-wide text-slate-500">
                <th className="py-1 pr-3 font-semibold">V.</th>
                <th className="py-1 pr-3 font-semibold">Datum</th>
                <th className="py-1 pr-3 font-semibold">Lektion</th>
                <th className="py-1 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody>
              {lessons.map((l) => (
                <tr key={l.id} className="break-inside-avoid border-b border-slate-200 align-top">
                  <td className="py-1.5 pr-3 tabular-nums text-slate-500">{isoWeek(l.lesson_date)}</td>
                  <td className="whitespace-nowrap py-1.5 pr-3">
                    {formatWeekday(l.lesson_date)}
                    {l.start_time ? ` ${formatTime(l.start_time)}` : ""}
                  </td>
                  <td className="py-1.5 pr-3">
                    <div className="font-medium">{l.title}</div>
                    <div data-opt="lektionsinnehall" className="mt-1 space-y-1 text-[13px] text-slate-700">
                      <PrintFields
                        fields={[
                          { title: "Mål", text: l.goals },
                          { title: "Genomförande", text: l.content },
                          { title: "Material", text: l.materials },
                          { title: "Läxa", text: l.homework },
                        ]}
                      />
                    </div>
                  </td>
                  <td className="py-1.5 text-slate-600">{LESSON_STATUS[l.status as keyof typeof LESSON_STATUS]?.label}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </PrintSection>
      )}
      <PrintFiles files={files} />
      <PrintFooter />
    </PrintShell>
  );
}
