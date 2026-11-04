import saved from "@/data/polymarket.json";
import type { BankId } from "@/lib/banks";
import type { Odds } from "@/lib/odds";
import type { Decision } from "@/lib/polymarket";
import type { DecidedMeeting } from "@/lib/track-record";

// What we already know from Polymarket, kept in the repo by scripts/update-polymarket.mts:
// settled meetings, which never change, and each bank's last forecast. Pages and builds
// use it so they don't depend on Polymarket for the past, and show the last forecast
// when Polymarket doesn't answer.
export type SavedMeeting = DecidedMeeting & { odds: Odds };
export type SavedBank = { meetings: SavedMeeting[]; forecast: Decision | null };

const banks = (saved as unknown as { banks: Partial<Record<BankId, SavedBank>> }).banks;

export const savedMeetings = (bankId: BankId) => banks[bankId]?.meetings ?? [];
export const savedForecast = (bankId: BankId) => banks[bankId]?.forecast ?? null;
