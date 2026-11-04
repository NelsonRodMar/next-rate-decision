// How the odds moved before a decided meeting.
export type Odds = {
  // Each outcome's probability at each horizon (null before the market opened), the
  // most likely the day before first.
  outcomes: { label: string; won: boolean; odds: (number | null)[] }[];
  // The leading outcome on each day of the market until the day before, oldest first.
  // The last one is our forecast the day before.
  leaders: { t: number; label: string; p: number }[];
};
