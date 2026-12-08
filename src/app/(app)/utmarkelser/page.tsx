import { Lock, Trophy } from "lucide-react";
import { requireUser } from "@/lib/supabase/server";
import { ACHIEVEMENTS, TIER_STYLES, TRACKS, nextMilestone, type AchievementTrack } from "@/lib/achievements";
import { AchievementIcon } from "@/components/achievement-toast";
import { Card, CardHeader, PageHeader, cn } from "@/components/ui";
import { formatDate } from "@/lib/dates";

export const metadata = { title: "Utmärkelser" };

export default async function AchievementsPage() {
  const { supabase } = await requireUser();
  // Ser till att nya milstolpar är utdelade innan listan hämtas.
  await supabase.rpc("sync_achievements");
  const [planned, completed, earnedRes] = await Promise.all([
    supabase.from("lessons").select("id", { count: "exact", head: true }).neq("status", "installd"),
    supabase.from("lessons").select("id", { count: "exact", head: true }).eq("status", "genomford"),
    supabase.from("achievements").select("key, earned_at"),
  ]);
  const counts: Record<AchievementTrack, number> = { planned: planned.count ?? 0, completed: completed.count ?? 0 };
  const earned = new Map((earnedRes.data ?? []).map((r) => [r.key, r.earned_at]));
  const earnedCount = ACHIEVEMENTS.filter((a) => earned.has(a.key)).length;

  return (
    <>
      <PageHeader
        title="Utmärkelser"
        description={`Milstolpar för dina planerade och genomförda lektioner. Du har låst upp ${earnedCount} av ${ACHIEVEMENTS.length}.`}
      />

      <div className="grid gap-4 sm:grid-cols-2">
        {TRACKS.map(({ track, label, verb }) => {
          const count = counts[track];
          const next = nextMilestone(track, count);
          const prev = [...ACHIEVEMENTS].reverse().find((a) => a.track === track && a.threshold <= count)?.threshold ?? 0;
          const pct = next ? Math.round(((count - prev) / (next.threshold - prev)) * 100) : 100;
          return (
            <Card key={track} className="p-5">
              <div className="text-sm font-medium text-slate-500 dark:text-slate-400">{label}</div>
              <div className="mt-1 text-3xl font-semibold tracking-tight">{count}</div>
              <div className="mt-4 h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                <div className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-violet-500 transition-all" style={{ width: `${pct}%` }} />
              </div>
              <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
                {next ? (
                  <>
                    {next.threshold - count} kvar till <span className="font-medium text-slate-700 dark:text-slate-300">{next.title}</span>
                  </>
                ) : (
                  `Alla milstolpar avklarade. ${verb === "Planera" ? "Snyggt planerat!" : "Imponerande!"}`
                )}
              </p>
            </Card>
          );
        })}
      </div>

      {TRACKS.map(({ track, label, verb }) => (
        <Card key={track} className="mt-6">
          <CardHeader title={label} />
          <ul className="grid gap-3 p-5 sm:grid-cols-2 lg:grid-cols-4">
            {ACHIEVEMENTS.filter((a) => a.track === track).map((a) => {
              const at = earned.get(a.key);
              const style = TIER_STYLES[a.tier];
              return (
                <li
                  key={a.key}
                  className={cn(
                    "flex flex-col items-center rounded-xl border px-4 py-5 text-center",
                    at ? "border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900" : "border-dashed border-slate-200 bg-slate-50/60 dark:border-slate-800 dark:bg-slate-950/40",
                  )}
                >
                  <span
                    className={cn(
                      "grid size-14 place-items-center rounded-full ring-4",
                      at ? cn(style.badge, style.ring, "shadow-sm") : "bg-slate-100 text-slate-400 ring-slate-100 dark:bg-slate-800 dark:text-slate-600 dark:ring-slate-800",
                    )}
                  >
                    {at ? <AchievementIcon achievement={a} className="size-6" /> : <Lock className="size-5" />}
                  </span>
                  <div className={cn("mt-3 text-sm font-semibold", at ? "text-slate-900 dark:text-slate-100" : "text-slate-500 dark:text-slate-400")}>{a.title}</div>
                  <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                    {at ? a.description : `${verb} ${a.threshold} ${a.threshold === 1 ? "lektion" : "lektioner"}`}
                  </div>
                  <div className="mt-2 text-[11px] font-medium uppercase tracking-wider text-slate-400 dark:text-slate-500">
                    {at ? `${style.label} · ${formatDate(at.slice(0, 10))}` : style.label}
                  </div>
                </li>
              );
            })}
          </ul>
        </Card>
      ))}

      <p className="mt-6 flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
        <Trophy className="size-4" /> Inställda lektioner räknas inte. En utmärkelse du har fått finns kvar även om du tar bort lektioner.
      </p>
    </>
  );
}
