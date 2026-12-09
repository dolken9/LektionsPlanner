import Link from "next/link";
import { PlanningShare } from "@/components/social/planning-share";
import { notFound } from "next/navigation";
import { CalendarRange, Pencil, Plus, Printer } from "lucide-react";
import { countLessonsByArea, getAreas, getAttachments, getBlock } from "@/lib/data";
import { Attachments } from "@/components/attachments";
import { deleteBlock, linkAreasToBlock } from "../../actions";
import { formatRange, termOf } from "@/lib/dates";
import { ButtonLink, Card, CardHeader, EmptyState, PageHeader } from "@/components/ui";
import { ColorDot, GradeTag, Prose, SubjectTag } from "@/components/bits";
import { DeleteButton } from "@/components/action-buttons";
import { AreaCard } from "@/components/area-card";
import { Timeline } from "@/components/timeline";
import { AddExisting, UnlinkButton, type LinkCandidate } from "@/components/link-existing";

export default async function BlockPage({ params }: PageProps<"/block/[id]">) {
  const { id } = await params;
  const [block, allAreas, counts, files] = await Promise.all([
    getBlock(id),
    getAreas(),
    countLessonsByArea(),
    getAttachments({ kind: "block", id }),
  ]);
  if (!block) notFound();
  const areas = allAreas.filter((a) => a.block_id === block.id);
  const candidates: LinkCandidate[] = allAreas
    .filter((a) => a.block_id !== block.id)
    .map((a) => ({
      id: a.id,
      title: a.title,
      meta: formatRange(a.start_date, a.end_date),
      subjectId: a.subject_id,
      subject: a.subject,
      linkedTo: a.block?.title ?? null,
    }));
  const addExisting = (size?: "sm" | "md") => (
    <AddExisting
      noun="områdesplaneringar"
      parentLabel="blocket"
      parentSubjectId={block.subject_id}
      candidates={candidates}
      action={linkAreasToBlock.bind(null, block.id)}
      size={size}
    />
  );
  const terms = [...new Set([termOf(block.start_date).label, termOf(block.end_date).label])].join(" – ");

  return (
    <>
      <PageHeader
        breadcrumb={<Link href="/block" className="hover:text-slate-700 dark:hover:text-slate-300">← Blockplanering</Link>}
        title={
          <span className="flex items-center gap-3">
            <ColorDot colorKey={block.color} className="size-3.5" /> {block.title}
          </span>
        }
        description={
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <span>{formatRange(block.start_date, block.end_date)}</span>
            <span className="text-slate-300 dark:text-slate-600">·</span>
            <span>{terms}</span>
            <SubjectTag subject={block.subject} />
            <GradeTag grade={block.grade} />
          </div>
        }
        actions={
          <>
            <PlanningShare type="block" id={block.id} />
            <ButtonLink href={`/utskrift/block/${block.id}`} variant="secondary"><Printer className="size-4" /> Skriv ut</ButtonLink>
            <ButtonLink href={`/block/${block.id}/redigera`} variant="secondary"><Pencil className="size-4" /> Redigera</ButtonLink>
            {addExisting()}
            <ButtonLink href={`/omraden/ny?block=${block.id}`}><Plus className="size-4" /> Ny områdesplanering</ButtonLink>
          </>
        }
      />

      {block.description && (
        <Card className="mb-6">
          <CardHeader title="Beskrivning" />
          <div className="p-5"><Prose text={block.description} /></div>
        </Card>
      )}

      {/* Block har inte egna filer längre. Filer som laddats upp tidigare visas så att de kan tas bort. */}
      {files.length > 0 && (
        <Card className="mb-6">
          <CardHeader title="Tidigare uppladdade filer" description="Lägg nya filer i områdesplaneringarna eller lektionerna i stället." />
          <div className="p-5">
            <Attachments files={files} />
          </div>
        </Card>
      )}

      {areas.length > 0 && (
        <Card className="mb-6 p-5">
          <Timeline
            start={block.start_date}
            end={block.end_date}
            rows={[
              {
                key: "areas",
                label: <span className="text-slate-500 dark:text-slate-400">Områden</span>,
                items: areas.map((a) => ({ id: a.id, href: `/omraden/${a.id}`, title: a.title, start: a.start_date, end: a.end_date, color: block.color, kind: "area" as const })),
              },
            ]}
          />
        </Card>
      )}

      <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-400 dark:text-slate-500">Områdesplaneringar i blocket</h2>
      {areas.length === 0 ? (
        <EmptyState
          icon={<CalendarRange className="size-5" />}
          title="Blocket är tomt"
          description="Skapa en ny områdesplanering eller lägg till en som du redan har gjort."
          action={
            <div className="flex flex-wrap justify-center gap-2">
              {addExisting("sm")}
              <ButtonLink href={`/omraden/ny?block=${block.id}`} size="sm"><Plus className="size-4" /> Ny områdesplanering</ButtonLink>
            </div>
          }
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {areas.map((a) => (
            <div key={a.id} className="flex flex-col">
              <AreaCard area={a} lessonCount={counts.get(a.id) ?? 0} />
              <div className="mt-1 flex justify-end">
                <UnlinkButton action={linkAreasToBlock.bind(null, null, [a.id])} title="Koppla loss från blocket" withLabel />
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="mt-10 flex items-center justify-between border-t border-slate-200 dark:border-slate-800 pt-6">
        <p className="text-xs text-slate-400 dark:text-slate-500">Områdesplaneringarna blir fristående om blocket tas bort.</p>
        <DeleteButton action={deleteBlock.bind(null, block.id)} label="Ta bort blocket" />
      </div>
    </>
  );
}
