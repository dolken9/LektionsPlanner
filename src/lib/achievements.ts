// Utmärkelser för lektioner. Milstolparna måste stämma med funktionen
// public.sync_achievements() i supabase/migrations/20261208230000_achievements.sql.

export type AchievementTrack = "planned" | "completed";
export type AchievementTier = "brons" | "silver" | "guld" | "platina";

export type Achievement = {
  key: string;
  track: AchievementTrack;
  threshold: number;
  title: string;
  description: string;
  tier: AchievementTier;
};

export const MILESTONES = [1, 10, 25, 50, 100, 250, 500, 1000] as const;

const TITLES: Record<AchievementTrack, Record<(typeof MILESTONES)[number], string>> = {
  planned: {
    1: "Första planeringen",
    10: "Igång",
    25: "Planeringsvana",
    50: "Halvvägs till hundra",
    100: "Hundra planerade",
    250: "Planeringsproffs",
    500: "Mästerplanerare",
    1000: "Legendarisk planerare",
  },
  completed: {
    1: "Första lektionen i hamn",
    10: "Tio i hamn",
    25: "På rull",
    50: "Femtio genomförda",
    100: "Hundra genomförda",
    250: "Rutinerad",
    500: "Klassrummets veteran",
    1000: "Tusen lektioner",
  },
};

function tierFor(threshold: number): AchievementTier {
  if (threshold >= 500) return "platina";
  if (threshold >= 100) return "guld";
  if (threshold >= 25) return "silver";
  return "brons";
}

function lessonsWord(n: number) {
  return n === 1 ? "lektion" : "lektioner";
}

export const TRACKS: { track: AchievementTrack; label: string; verb: string }[] = [
  { track: "planned", label: "Planerade lektioner", verb: "Planera" },
  { track: "completed", label: "Genomförda lektioner", verb: "Genomför" },
];

export const ACHIEVEMENTS: Achievement[] = TRACKS.flatMap(({ track }) =>
  MILESTONES.map((threshold) => ({
    key: `${track}_${threshold}`,
    track,
    threshold,
    title: TITLES[track][threshold],
    description:
      track === "planned"
        ? `Du har planerat ${threshold} ${lessonsWord(threshold)}.`
        : `Du har genomfört ${threshold} ${lessonsWord(threshold)}.`,
    tier: tierFor(threshold),
  })),
);

export function achievementByKey(key: string) {
  return ACHIEVEMENTS.find((a) => a.key === key);
}

/** Nästa milstolpe för ett visst antal, eller null om alla är avklarade. */
export function nextMilestone(track: AchievementTrack, count: number) {
  return ACHIEVEMENTS.find((a) => a.track === track && a.threshold > count) ?? null;
}

export const TIER_STYLES: Record<AchievementTier, { badge: string; ring: string; label: string }> = {
  brons: {
    badge: "bg-gradient-to-br from-amber-200 to-orange-400 text-orange-950 dark:from-amber-400/80 dark:to-orange-600/80 dark:text-orange-50",
    ring: "ring-orange-200 dark:ring-orange-500/30",
    label: "Brons",
  },
  silver: {
    badge: "bg-gradient-to-br from-slate-100 to-slate-400 text-slate-800 dark:from-slate-300/80 dark:to-slate-500/80 dark:text-slate-50",
    ring: "ring-slate-300 dark:ring-slate-500/40",
    label: "Silver",
  },
  guld: {
    badge: "bg-gradient-to-br from-yellow-100 to-amber-400 text-amber-950 dark:from-yellow-300/80 dark:to-amber-500/80 dark:text-amber-50",
    ring: "ring-amber-300 dark:ring-amber-400/40",
    label: "Guld",
  },
  platina: {
    badge: "bg-gradient-to-br from-indigo-200 to-violet-500 text-white dark:from-indigo-400/80 dark:to-violet-600/80",
    ring: "ring-violet-300 dark:ring-violet-500/40",
    label: "Platina",
  },
};
