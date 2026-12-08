import Link from "next/link";
import { getSubjects } from "@/lib/data";
import { termOf, todayISO } from "@/lib/dates";
import { PageHeader } from "@/components/ui";
import { BlockForm } from "@/components/forms/block-form";

export const metadata = { title: "Nytt block" };

export default async function NewBlockPage({ searchParams }: PageProps<"/block/ny">) {
  const sp = await searchParams;
  const subjects = await getSubjects();
  const start = typeof sp.start === "string" && /^\d{4}-\d{2}-\d{2}$/.test(sp.start) ? sp.start : todayISO();
  const term = termOf(start);
  const end = term.label.startsWith("HT") ? `${term.end.slice(0, 4)}-12-20` : `${term.end.slice(0, 4)}-06-10`;
  return (
    <>
      <PageHeader breadcrumb={<Link href="/block" className="hover:text-slate-700 dark:hover:text-slate-300">← Blockplanering</Link>} title="Nytt block" />
      <BlockForm subjects={subjects} defaults={{ start, end }} />
    </>
  );
}
