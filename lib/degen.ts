import type { Decision } from "@/lib/polymarket";

export const STAKE = 100;

export type Position = {
  label: string;
  payout: number; // what the stake pays if this outcome wins
  profit: number;
};

// What a stake pays on the expected outcome at its current price, or null once the
// decision is out (its market can stay open for a while) or there's nothing left to win.
// A YES share costs its price and pays $1 if the outcome wins.
export function degenPosition(d: Decision): Position | null {
  const { label, price } = d.implied;
  if (new Date(d.announcementDate) <= new Date(d.updatedAt) || price <= 0 || price >= 1) return null;
  const payout = STAKE / price;
  return { label, payout, profit: payout - STAKE };
}
