// How the odds moved before a decided meeting.
export type Odds = {
  // Each outcome's probability at each horizon (null before the market opened), the
  // most likely the day before first.
  outcomes: { label: string; won: boolean; odds: (number | null)[] }[];
  // The leading outcome on each day of the market until the day before, oldest first.
  // The last one is our forecast the day before.
  leaders: { t: number; label: string; p: number }[];
};

// A probability as a sentence says it: "a 97%", but "an 80%" or "an 11%" as the number is
// read, and "more than a 99%" rather than a rounded 100%, as in "give this a 97% chance".
export function chance(p: number) {
  if (p >= 0.995) return "more than a 99%";
  const n = Math.round(p * 100);
  const an = n === 8 || n === 11 || n === 18 || (n >= 80 && n <= 89);
  return `${an ? "an" : "a"} ${n}%`;
}
