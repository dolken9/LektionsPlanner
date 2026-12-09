import Link from "next/link";
import { getBlock, getBlocks, getScheduleClassNames, getSubjects } from "@/lib/data";
import { addDays, todayISO } from "@/lib/dates";
import { PageHeader } from "@/components/ui";
import { AreaForm } from "@/components/forms/area-form";

export const metadata = { title: "Ny områdesplanering" };

export default async function NewAreaPage({ searchParams }: PageProps<"/omraden/ny">) {
  const sp = await searchParams;
  const blockId = typeof sp.block === "string" ? sp.block : undefined;
  const [subjects, blocks, block, classes] = await Promise.all([getSubjects(), getBlocks(), blockId ? getBlock(blockId) : null, getScheduleClassNames()]);
  const today = todayISO();
  const start = block && block.start_date > today ? block.start_date : today;
  return (
    <>
      <PageHeader
        breadcrumb={<Link href={block ? `/block/${block.id}` : "/omraden"} className="hover:text-slate-700 dark:hover:text-slate-300">← {block ? block.title : "Områdesplaneringar"}</Link>}
        title="Ny områdesplanering"
      />
      <AreaForm
        subjects={subjects}
        classes={classes}
        blocks={blocks}
        defaults={{ blockId, subjectId: block?.subject_id ?? undefined, start, end: addDays(start, 34) }}
      />
    </>
  );
}
