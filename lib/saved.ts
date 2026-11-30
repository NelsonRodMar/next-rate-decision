import saved from "@/data/polymarket.json";
import type { BankId } from "@/lib/banks";
import type { CalendarMeeting } from "@/lib/calendars";
import type { Odds } from "@/lib/odds";
import type { Decision } from "@/lib/polymarket";
import type { DecidedMeeting } from "@/lib/track-record";

// What we already know, kept in the repo by scripts/update-polymarket.mts: settled
// meetings, which never change, each bank's last forecast, and its official calendar
// from the start of the year. Pages and builds use it so they don't depend on Polymarket
// for the past, show the last forecast when Polymarket doesn't answer, and keep the
// official dates when a bank's site can't be read.
export type SavedMeeting = DecidedMeeting & { odds: Odds };
export type SavedBank = {
  meetings: SavedMeeting[];
  forecast: Decision | null;
  calendar?: CalendarMeeting[]; // in date order
};

const banks = (saved as unknown as { banks: Partial<Record<BankId, SavedBank>> }).banks;

export const savedMeetings = (bankId: BankId) => banks[bankId]?.meetings ?? [];
export const savedForecast = (bankId: BankId) => banks[bankId]?.forecast ?? null;
export const savedCalendar = (bankId: BankId) => banks[bankId]?.calendar ?? [];
