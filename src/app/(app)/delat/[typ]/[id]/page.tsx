import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Copy, Eye, PencilLine } from "lucide-react";
import { getSharedPlanning } from "@/lib/social";
import { OWN_HREF, SLUG_TYPE, TYPE_LABEL, sharedHref } from "@/lib/social-shared";
import { AREA_STATUS, LESSON_STATUS, color } from "@/lib/constants";
import { formatRange, formatTime, formatWeekday, todayISO } from "@/lib/dates";
import { Badge, Card, CardHeader, PageHeader } from "@/components/ui";
import { ActionButton } from "@/components/action-buttons";
import { copyPlanning } from "../../../social-actions";
import { AddSharedLessonForm, SharedEditForm } from "./shared-forms";

export const metadata = { title: "Delad planering" };

const UUID = /^[0-9a-f-]{36}$/i;
const stamp = new Intl.DateTimeFormat("sv-SE", { dateStyle: "medium", timeStyle: "short", timeZone: "Europe/Stockholm" });

export default async function SharedPlanningPage({ params }: PageProps<"/delat/[typ]/[id]">) {
  const { typ, id } = await params;
  const type = SLUG_TYPE[typ];
  if (!type || !UUID.test(id)) notFound();
  const data = await getSharedPlanning(type, id);
  if (!data?.item) notFound();
  // Ägaren redigerar sin planering på den vanliga sidan.
  if (data.access === "owner") redirect(`${OWN_HREF[type]}/${id}`);
  const { item } = data;
  const canEdit = data.access === "edit";
  const classes = item.classes ?? [];
  const today = todayISO();

  return (
    <>
      <PageHeader
        breadcrumb={
          data.parent ? (
            <Link href={sharedHref(data.parent.type, data.parent.id)} className="hover:text-slate-700 dark:hover:text-slate-300">← {data.parent.title}</Link>
          ) : (
            <Link href="/delat" className="hover:text-slate-700 dark:hover:text-slate-300">← Delat med mig</Link>
          )
        }
        title={item.title}
        description={
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <span>{TYPE_LABEL[type]} av {data.owner_name}</span>
            {item.subject_name && (
              <Badge className={color(item.subject_color).soft}>{item.subject_name}</Badge>
            )}
            {classes.map((c) => <Badge key={c}>{c}</Badge>)}
            {canEdit ? (
              <Badge className="bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300"><PencilLine className="size-3" /> Ni samplanerar</Badge>
            ) : (
              <Badge><Eye className="size-3" /> Bara läsa</Badge>
            )}
          </div>
        }
        actions={
          <ActionButton action={copyPlanning.bind(null, type, id)}>
            <Copy className="size-4" /> Kopiera till mina planeringar
          </ActionButton>
        }
      />

      <div className="grid gap-6 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <CardHeader
            title={canEdit ? "Planera tillsammans" : "Planering"}
            description={`Senast ändrad ${stamp.format(new Date(item.updated_at))}`}
          />
          <div className="p-5">
            <SharedEditForm key={item.updated_at} type={type} item={item} readOnly={!canEdit} />
          </div>
        </Card>

        {type !== "lesson" && (
          <Card className="lg:col-span-2">
            <CardHeader title={type === "block" ? "Områdesplaneringar" : "Lektioner"} description={`${data.children.length} st`} />
            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              {data.children.map((c) => {
                const s = c.type === "lesson" ? LESSON_STATUS[c.status as keyof typeof LESSON_STATUS] : AREA_STATUS[c.status as keyof typeof AREA_STATUS];
                return (
                  <li key={c.id}>
                    <Link href={sharedHref(c.type, c.id)} className="flex items-center gap-3 px-5 py-3 hover:bg-slate-50 dark:hover:bg-slate-800/40">
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-sm font-medium">{c.title}</div>
                        <div className="text-xs text-slate-500 dark:text-slate-400">
                          {c.type === "lesson"
                            ? `${formatWeekday(c.start_date)}${c.start_time ? ` · ${formatTime(c.start_time)}` : ""}`
                            : formatRange(c.start_date, c.end_date ?? c.start_date)}
                        </div>
                      </div>
                      {c.status !== "planerad" && s && <Badge className={s.cls}>{s.label}</Badge>}
                    </Link>
                  </li>
                );
              })}
              {data.children.length === 0 && <li className="px-5 py-6 text-center text-sm text-slate-500 dark:text-slate-400">Inget här än.</li>}
            </ul>
            {type === "area" && canEdit && (
              <div className="border-t border-slate-100 p-4 dark:border-slate-800">
                <AddSharedLessonForm
                  areaId={id}
                  defaultDate={today >= String(item.start_date) && today <= String(item.end_date) ? today : String(item.start_date)}
                />
              </div>
            )}
          </Card>
        )}
      </div>
    </>
  );
}
