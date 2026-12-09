import Link from "next/link";
import { Check, ChevronLeft, ChevronRight, Trash2 } from "lucide-react";
import { getClasses, getProfile, getScheduleColors, getScheduleSlots, getSubjects, type ScheduleSlot } from "@/lib/data";
import { addDays, formatShort, isoWeek, startOfWeek, todayISO } from "@/lib/dates";
import { getClassSchedule, getClasses as getSkola24Classes, rateLimit, Skola24Error, type Skola24Class, type Skola24Lesson } from "@/lib/skola24";
import { isoWeekYear, matchClass, matchSubject } from "@/lib/schedule";
import { removeScheduleSlot } from "../actions";
import { Alert, Card, PageHeader, buttonClass, cn } from "@/components/ui";
import { passStyle } from "@/lib/class-colors";
import { SchoolForm } from "./school-form";
import { ClassPicker } from "./class-picker";
import { ClassSchedule } from "./class-schedule";
import { ScheduleColorSettings } from "./schedule-colors";

export const metadata = { title: "Skapa schema" };

const WEEKDAYS = ["Måndag", "Tisdag", "Onsdag", "Torsdag", "Fredag", "Lördag", "Söndag"];

function Step({ n, title, done, children }: { n: number; title: string; done?: boolean; children: React.ReactNode }) {
  return (
    <Card className="p-6">
      <h2 className="mb-4 flex items-center gap-3 font-semibold">
        <span
          className={cn(
            "flex size-7 shrink-0 items-center justify-center rounded-full text-sm",
            done ? "bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300" : "bg-accent-100 dark:bg-accent-500/20 text-accent-700 dark:text-accent-300",
          )}
        >
          {done ? <Check className="size-4" /> : n}
        </span>
        {title}
      </h2>
      {children}
    </Card>
  );
}

const sameSlot = (s: ScheduleSlot, l: Skola24Lesson, className: string) =>
  s.weekday === l.day && s.start_time.slice(0, 5) === l.start && s.end_time.slice(0, 5) === l.end && s.title === l.title && s.class_name === className;

export default async function CreateSchedulePage({ searchParams }: PageProps<"/skapa-schema">) {
  const sp = await searchParams;
  const [{ profile, user }, slots, subjects, myClasses, colors] = await Promise.all([getProfile(), getScheduleSlots(), getSubjects(), getClasses(), getScheduleColors()]);
  const host = profile?.skola24_host ?? "";
  const unitGuid = profile?.skola24_unit_guid ?? "";
  const hasSchool = Boolean(host && unitGuid);

  const today = todayISO();
  const raw = typeof sp.vecka === "string" && /^\d{4}-\d{2}-\d{2}$/.test(sp.vecka) ? sp.vecka : today;
  const monday = startOfWeek(raw);
  const classGuid = typeof sp.klass === "string" ? sp.klass : "";

  let classes: Skola24Class[] = [];
  let classesError: string | null = null;
  let lessons: Skola24Lesson[] = [];
  let scheduleError: string | null = null;

  if (hasSchool) {
    try {
      classes = await getSkola24Classes(host, unitGuid);
      if (classes.length === 0) classesError = "Skolan visar inga klasser i Skola24.";
    } catch (e) {
      classesError = e instanceof Skola24Error ? e.message : "Kunde inte hämta klasserna från Skola24.";
    }
  }
  const chosen = classes.find((c) => c.guid === classGuid) ?? null;
  if (hasSchool && chosen) {
    if (!rateLimit(`class-schedule:${user.id}`, 40)) {
      scheduleError = "Du har hämtat många scheman på kort tid. Vänta en minut och försök igen.";
    } else {
      try {
        lessons = await getClassSchedule({ host, unitGuid, classGuid: chosen.guid, ...isoWeekYear(monday) });
      } catch (e) {
        scheduleError = e instanceof Skola24Error ? e.message : "Kunde inte hämta klassens schema från Skola24.";
      }
    }
  }

  const weekHref = (d: string) => `/skapa-schema?klass=${encodeURIComponent(classGuid)}&vecka=${d}`;

  return (
    <>
      <PageHeader
        title="Skapa schema"
        description="Bygg ditt eget lärarschema genom att plocka dina lektioner från klassernas scheman i Skola24."
      />

      <div className="grid max-w-5xl gap-6">
        <Card className="p-6">
          <h2 className="mb-2 font-semibold">Så skapar du ditt schema</h2>
          <ol className="list-decimal space-y-1.5 pl-5 text-sm text-slate-600 dark:text-slate-300">
            <li><b>Välj kommun och skola.</b> Välj din kommun i listan (skolorna hämtas direkt), välj din skola och tryck <i>Spara skola</i>.</li>
            <li><b>Välj en klass du undervisar.</b> Klassens schema för veckan visas.</li>
            <li><b>Klicka på dina lektioner.</b> Är du mattelärare i 9C, öppna 9C, filtrera på <i>Matematik</i> och tryck <i>Lägg till</i> på mattelektionerna. Tider och dag följer med. Lektioner som går samtidigt, som språkval, ligger i en ruta där du väljer din i listan.</li>
            <li><b>Upprepa för dina andra klasser.</b> Allt du lägger till samlas i <i>Ditt schema</i> längst ner.</li>
          </ol>
          <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">
            Ditt schema gäller varje vecka och syns under <Link href="/lektioner" className="font-medium text-accent-600 dark:text-accent-400 hover:underline">Lektioner</Link>.
            Där kan du klicka på ett pass för att planera lektionen med tid, ämne och klass ifyllda.
          </p>
        </Card>

        <Step n={1} title="Välj kommun och skola" done={hasSchool}>
          {hasSchool && (
            <p className="mb-4 text-sm text-slate-600 dark:text-slate-300">
              Vald skola: <b>{profile?.skola24_unit_name ?? "okänd"}</b> ({host}). Byt nedan om det behövs.
            </p>
          )}
          <SchoolForm host={host} unitGuid={unitGuid} unitName={profile?.skola24_unit_name ?? ""} hasSchool={Boolean(profile?.school)} />
        </Step>

        <Step n={2} title="Välj en klass du undervisar" done={Boolean(chosen)}>
          {!hasSchool ? (
            <p className="text-sm text-slate-500 dark:text-slate-400">Välj skola i steg 1 först.</p>
          ) : classesError ? (
            <Alert>{classesError}</Alert>
          ) : (
            <ClassPicker classes={classes} value={chosen?.guid ?? ""} monday={monday} />
          )}
        </Step>

        {chosen && (
          <Step n={3} title={`Klicka på dina lektioner i ${chosen.name}`}>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Link href={weekHref(addDays(monday, -7))} className={buttonClass({ variant: "secondary", size: "sm" })} aria-label="Föregående vecka"><ChevronLeft className="size-4" /></Link>
                <Link href={weekHref(addDays(monday, 7))} className={buttonClass({ variant: "secondary", size: "sm" })} aria-label="Nästa vecka"><ChevronRight className="size-4" /></Link>
              </div>
              <div className="text-sm font-semibold">
                Vecka {isoWeek(monday)} <span className="font-normal text-slate-500 dark:text-slate-400">· {formatShort(monday)} – {formatShort(addDays(monday, 4))}</span>
              </div>
            </div>
            {scheduleError ? (
              <Alert>{scheduleError}</Alert>
            ) : lessons.length === 0 ? (
              <p className="text-sm text-slate-500 dark:text-slate-400">Inga lektioner den här veckan. Är det lov? Prova nästa vecka.</p>
            ) : (
              <ClassSchedule
                className={chosen.name}
                lessons={lessons.map((l) => {
                  const subjectId = matchSubject(l.title, subjects);
                  return {
                    ...l,
                    subjectId,
                    classId: matchClass(chosen.name, subjectId, myClasses),
                    savedId: slots.find((s) => sameSlot(s, l, chosen.name))?.id ?? null,
                  };
                })}
              />
            )}
          </Step>
        )}

        <Card className="p-6">
          <h2 className="mb-1 font-semibold">Ditt schema</h2>
          <p className="mb-4 text-sm text-slate-500 dark:text-slate-400">
            {slots.length === 0 ? "Du har inte lagt till några lektioner än." : `${slots.length} ${slots.length === 1 ? "lektion" : "lektioner"} i veckan.`}
          </p>
          {slots.length > 0 && <ScheduleColorSettings classNames={slots.map((s) => s.class_name)} colors={colors} />}
          {slots.length > 0 && (
            <div className="grid gap-3 md:grid-cols-5">
              {[1, 2, 3, 4, 5, 6, 7].filter((d) => d <= 5 || slots.some((s) => s.weekday === d)).map((d) => (
                <div key={d}>
                  <div className="mb-2 text-sm font-semibold text-slate-700 dark:text-slate-300">{WEEKDAYS[d - 1]}</div>
                  <div className="space-y-2">
                    {slots.filter((s) => s.weekday === d).map((s) => {
                      const style = passStyle(s.title, s.class_name, colors);
                      return (
                      <form key={s.id} action={removeScheduleSlot} className={cn("relative flex items-start justify-between gap-2 overflow-hidden rounded-xl py-2 pl-3.5 pr-2.5 text-xs ring-1", style.card)}>
                        <span className={cn("absolute inset-y-0 left-0 w-1", style.bar)} />
                        <input type="hidden" name="id" value={s.id} />
                        <div>
                          <div className="text-slate-500 dark:text-slate-400">{s.start_time.slice(0, 5)}–{s.end_time.slice(0, 5)}</div>
                          <div className="font-medium text-slate-800 dark:text-slate-100">{s.title}{s.class_name && ` · ${s.class_name}`}</div>
                        </div>
                        <button type="submit" className="text-slate-400 hover:text-rose-600 dark:hover:text-rose-400" aria-label="Ta bort"><Trash2 className="size-3.5" /></button>
                      </form>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </>
  );
}
