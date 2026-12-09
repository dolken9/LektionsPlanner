import Link from "next/link";
import { notFound } from "next/navigation";
import { getArea, getBlocks, getScheduleClassNames, getSubjects } from "@/lib/data";
import { PageHeader } from "@/components/ui";
import { AreaForm } from "@/components/forms/area-form";

export const metadata = { title: "Redigera områdesplanering" };

export default async function EditAreaPage({ params }: PageProps<"/omraden/[id]/redigera">) {
  const { id } = await params;
  const [area, subjects, blocks, classes] = await Promise.all([getArea(id), getSubjects(), getBlocks(), getScheduleClassNames()]);
  if (!area) notFound();
  return (
    <>
      <PageHeader breadcrumb={<Link href={`/omraden/${id}`} className="hover:text-slate-700 dark:hover:text-slate-300">← {area.title}</Link>} title="Redigera områdesplanering" />
      <AreaForm area={area} subjects={subjects} classes={classes} blocks={blocks} />
    </>
  );
}
