import Link from "next/link";
import { notFound } from "next/navigation";
import { getBlock, getSubjects } from "@/lib/data";
import { PageHeader } from "@/components/ui";
import { BlockForm } from "@/components/forms/block-form";

export const metadata = { title: "Redigera block" };

export default async function EditBlockPage({ params }: PageProps<"/block/[id]/redigera">) {
  const { id } = await params;
  const [block, subjects] = await Promise.all([getBlock(id), getSubjects()]);
  if (!block) notFound();
  return (
    <>
      <PageHeader breadcrumb={<Link href={`/block/${id}`} className="hover:text-slate-700 dark:hover:text-slate-300">← {block.title}</Link>} title="Redigera block" />
      <BlockForm block={block} subjects={subjects} />
    </>
  );
}
