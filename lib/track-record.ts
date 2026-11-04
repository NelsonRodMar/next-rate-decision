import { STAKE } from "@/lib/degen";
import type { Direction } from "@/lib/polymarket";

// What the track record calculates from a bank's past meetings. It's kept apart from
// the Polymarket requests in lib/accuracy.ts because it also runs in the browser, when
// a visitor picks how many meetings to count.

// How many of the most recent meetings count until a visitor picks another number.
// Phones get as many as fit on one line.
export const DEFAULT_MEETINGS = 15;
export const DEFAULT_MEETINGS_ON_PHONES = 9;

// Same snapshot horizons as https://polymarket.com/accuracy.
export const HORIZONS = [
  { label: "1 month before", seconds: 30 * 86_400 },
  { label: "1 week before", seconds: 7 * 86_400 },
  { label: "1 day before", seconds: 86_400 },
];
export const WEEK_BEFORE = HORIZONS.findIndex((h) => h.seconds === 7 * 86_400);

export type Meeting = {
  decidedAt: string; // ISO, when the bank announced the decision
  meetingLabel: string; // dates from the bank's calendar, e.g. "Sep 15-16, 2026"
  meetingLongLabel: string; // the same, e.g. "September 15-16, 2026"
  label: string; // e.g. "Cut 25 bps"
  direction: Direction;
  url: string; // the meeting's market on Polymarket
  path: string; // the meeting's page on this site, e.g. "/fed/2026-09"
};

export type Miss = Meeting & { horizon: string; predicted: string };

export type Call = { label: string; direction: Direction };

export type DecidedMeeting = {
  meeting: Meeting;
  winnerTitle: string;
  calls: (string | null)[]; // the leading market title at each horizon
  prices: (number | null)[]; // what its YES share cost then
  forecast: (Call | null)[]; // the same, described; null before the market opened
};

export type Backtest = {
  meetings: number;
  wins: number;
  staked: number;
  returned: number;
  compounded: number; // one stake with its winnings rolled over each time: a loss ends at 0
};

export type Accuracy = {
  horizons: { label: string; correct: number; total: number }[];
  meetings: Meeting[]; // oldest first
  misses: Miss[];
};

// A stake on our forecast a week before each meeting, wins and losses alike: a winning
// YES share pays $1, a losing one nothing. Each meeting gets a fresh stake, nothing is
// reinvested, and meetings without a market a week before are left out.
export function backtest(
  meetings: Pick<DecidedMeeting, "calls" | "prices" | "winnerTitle">[],
): Backtest {
  const bets = meetings.filter((m) => (m.prices[WEEK_BEFORE] ?? 0) > 0);
  const wins = bets.filter((m) => m.calls[WEEK_BEFORE] === m.winnerTitle);
  return {
    meetings: bets.length,
    wins: wins.length,
    staked: bets.length * STAKE,
    returned: wins.reduce((sum, m) => sum + STAKE / m.prices[WEEK_BEFORE]!, 0),
    compounded: bets.reduce(
      (total, m) => (m.calls[WEEK_BEFORE] === m.winnerTitle ? total / m.prices[WEEK_BEFORE]! : 0),
      STAKE,
    ),
  };
}

// Did the market's leading outcome match the result? Mirrors Polymarket's accuracy methodology.
export function summarize(meetings: DecidedMeeting[]): Accuracy {
  return {
    horizons: HORIZONS.map(({ label }, i) => {
      const called = meetings.filter((s) => s.calls[i] !== null);
      return {
        label,
        correct: called.filter((s) => s.calls[i] === s.winnerTitle).length,
        total: called.length,
      };
    }),
    meetings: meetings.map((s) => s.meeting),
    misses: meetings.flatMap((s) =>
      s.calls.flatMap((call, i) =>
        call !== null && call !== s.winnerTitle
          ? [
              {
                ...s.meeting,
                horizon: HORIZONS[i].label,
                predicted: s.forecast[i]?.label ?? call,
              },
            ]
          : [],
      ),
    ),
  };
}
