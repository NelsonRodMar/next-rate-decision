import type { Decision } from "@/lib/polymarket";

export const STAKE = 100;

// Shown when at least this long is left: annualizing the last hours gives absurd rates.
const MIN_DAYS_FOR_APR = 1;

export type Position = {
  label: string;
  days: number; // left until the decision
  payout: number; // what the stake pays if this outcome wins
  profit: number;
  apr: number | null; // simple annual rate until the decision, null when it's too close
};

// What a stake pays on the expected outcome at its current price, or null once the
// decision is out (its market can stay open for a while) or there's nothing left to win.
// A YES share costs its price and pays $1 if the outcome wins.
// The APR is simple, without compounding: the money is locked until the decision and
// can't be reinvested at the same rate afterwards.
export function degenPosition(d: Decision): Position | null {
  const { label, price } = d.implied;
  const days = (new Date(d.announcementDate).getTime() - new Date(d.updatedAt).getTime()) / 86_400_000;
  if (days <= 0 || price <= 0 || price >= 1) return null;
  const payout = STAKE / price;
  const profit = payout - STAKE;
  return {
    label,
    days,
    payout,
    profit,
    apr: days >= MIN_DAYS_FOR_APR ? (profit / STAKE) * (365 / days) : null,
  };
}
