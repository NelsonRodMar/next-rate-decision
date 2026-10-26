import type { Direction } from "@/lib/polymarket";

// Shared card used for the sections below the hero.
export const CARD =
  "flex w-full flex-col items-center rounded-3xl border border-black/5 bg-white/70 p-5 text-center shadow-sm backdrop-blur sm:p-6 dark:border-white/10 dark:bg-white/5";

export const THEMES: Record<
  Direction,
  { text: string; glow: string; badge: string; headline: string; icon: string }
> = {
  cut: {
    text: "from-emerald-500 to-teal-600 dark:from-emerald-300 dark:to-teal-400",
    glow: "bg-emerald-300/40 dark:bg-emerald-500/20",
    badge: "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300",
    headline: "Rates are expected to go down",
    icon: "M12 5v14m0 0-6-6m6 6 6-6",
  },
  hold: {
    text: "from-sky-500 to-indigo-600 dark:from-sky-300 dark:to-indigo-400",
    glow: "bg-sky-300/40 dark:bg-sky-500/20",
    badge: "bg-sky-100 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300",
    headline: "Rates are expected to stay the same",
    icon: "M5 9h14M5 15h14",
  },
  hike: {
    text: "from-rose-500 to-orange-500 dark:from-rose-300 dark:to-orange-300",
    glow: "bg-rose-300/40 dark:bg-rose-500/20",
    badge: "bg-rose-100 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300",
    headline: "Rates are expected to go up",
    icon: "M12 19V5m0 0-6 6m6-6 6 6",
  },
};
