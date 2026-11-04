import { cacheLife } from "next/cache";
import { BANKS, type Bank, type BankId } from "@/lib/banks";
import { STAKE } from "@/lib/degen";
import { findMeeting, type CalendarMeeting } from "@/lib/calendars";
import { meetingKey, meetingPath } from "@/lib/meeting-path";
import {
  meetingFromDescription,
  decisionMoment,
  polymarketEventUrl,
  type Direction,
} from "@/lib/polymarket";

const GAMMA_API = "https://gamma-api.polymarket.com";
const CLOB_API = "https://clob.polymarket.com";

// Score and show only the most recent meetings, so the section keeps a fixed size.
const MAX_MEETINGS = 15;

// Same snapshot horizons as https://polymarket.com/accuracy.
export const HORIZONS = [
  { label: "1 month before", seconds: 30 * 86_400 },
  { label: "1 week before", seconds: 7 * 86_400 },
  { label: "1 day before", seconds: 86_400 },
];
export const WEEK_BEFORE = HORIZONS.findIndex((h) => h.seconds === 7 * 86_400);

type GammaMarket = {
  groupItemTitle: string;
  outcomePrices: string; // JSON string: ["yesPrice", "noPrice"]
  clobTokenIds: string; // JSON string: ["yesToken", "noToken"]
  closedTime?: string; // e.g. "2026-09-16 20:02:43+00"
};

type GammaEvent = {
  slug: string;
  title: string;
  description: string;
  endDate: string;
  markets: GammaMarket[];
};

type PricePoint = { t: number; p: number };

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

type Call = { label: string; direction: Direction };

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
  backtest: Backtest;
  horizons: { label: string; correct: number; total: number }[];
  meetings: Meeting[]; // oldest first
  misses: Miss[];
};

// Bucket titles changed over time ("No Change", "25+ bps increase", "75+ bps decrease"...).
function describe(title: string): Call | null {
  if (/no change/i.test(title)) return { label: "Hold", direction: "hold" };
  // Direction-only markets: "Increase" / "Decrease".
  if (/^increase$/i.test(title)) return { label: "Hike", direction: "hike" };
  if (/^decrease$/i.test(title)) return { label: "Cut", direction: "cut" };
  const match = title.match(/(\d+\+?) bps (decrease|increase)/i);
  if (!match) return null;
  const cut = match[2].toLowerCase() === "decrease";
  return {
    label: `${cut ? "Cut" : "Hike"} ${match[1]} bps`,
    direction: cut ? "cut" : "hike",
  };
}

const parseClosedTime = (s: string) =>
  new Date(s.replace(" ", "T").replace(/\+00$/, "Z")).getTime() / 1000;

// Markets can resolve days after the meeting, so date each one by its decision day.
// Older descriptions omit the meeting dates; their endDate falls on the decision day in UTC.
function decisionDate(bank: Bank, event: GammaEvent) {
  const fromDescription = meetingFromDescription(bank, event.description)?.announcementDate;
  if (fromDescription) return fromDescription;
  const end = new Date(event.endDate);
  return decisionMoment(bank, end.getUTCFullYear(), end.getUTCMonth(), end.getUTCDate());
}

// The bank's own dates for the meeting, short and long. Calendars that only list
// upcoming meetings (Bank of England, ECB) fall back to the dates in the market's
// description, then to the decision day.
function meetingLabels(
  bank: Bank,
  event: GammaEvent,
  decidedAt: string,
  calendar: CalendarMeeting[],
) {
  const listed =
    findMeeting(calendar, decidedAt, bank.timeZone) ??
    meetingFromDescription(bank, event.description)?.meeting;
  const day = (month: "short" | "long") =>
    new Date(decidedAt).toLocaleDateString("en-US", {
      month,
      day: "numeric",
      year: "numeric",
      timeZone: bank.timeZone,
    });
  return {
    meetingLabel: listed?.shortLabel ?? day("short"),
    meetingLongLabel: listed?.label ?? day("long"),
  };
}

async function getResolvedEvents(bank: Bank) {
  const bySlug = new Map<string, GammaEvent>();
  for (const filter of bank.polymarket.history) {
    for (let offset = 0; offset < 1000; offset += 100) {
      const params = new URLSearchParams({
        ...filter,
        closed: "true",
        limit: "100",
        offset: String(offset),
      });
      const res = await fetch(`${GAMMA_API}/events?${params}`);
      if (!res.ok) throw new Error(`Polymarket API responded ${res.status}`);
      const page = (await res.json()) as GammaEvent[];
      for (const event of page) bySlug.set(event.slug, event);
      if (page.length < 100) break;
    }
  }
  return [...bySlug.values()].filter((e) => bank.polymarket.title.test(e.title));
}

// Polymarket stops accepting connections when hundreds of price histories are asked
// for at once, as when a build renders several banks' pages in parallel.
const MAX_REQUESTS = 6;
let requests = 0;
const waiting: (() => void)[] = [];

async function limited<T>(request: () => Promise<T>): Promise<T> {
  while (requests >= MAX_REQUESTS) await new Promise<void>((go) => waiting.push(go));
  requests++;
  try {
    return await request();
  } finally {
    requests--;
    waiting.shift()?.();
  }
}

// Only asked for settled markets, whose history no longer changes.
async function getDailyPrices(tokenId: string): Promise<PricePoint[]> {
  "use cache";
  cacheLife("max");

  const params = new URLSearchParams({
    market: tokenId,
    interval: "max",
    fidelity: "1440",
  });
  const res = await limited(() => fetch(`${CLOB_API}/prices-history?${params}`));
  if (!res.ok) throw new Error(`Polymarket CLOB responded ${res.status}`);
  return ((await res.json()) as { history: PricePoint[] }).history;
}

// A settled meeting's result, and the market behind it.
export type Settled = { meeting: Meeting; winnerTitle: string; event: GammaEvent };

// Every settled meeting with its result, oldest first: a few requests to Polymarket,
// without the price histories.
export async function getSettledMeetings(bankId: BankId): Promise<Settled[]> {
  "use cache";
  cacheLife("hours");

  const bank = BANKS[bankId];
  const [events, calendar] = await Promise.all([
    getResolvedEvents(bank),
    // Labels fall back to the decision day if the bank's site is unreachable.
    bank.calendar().catch(() => []),
  ]);
  return events
    .flatMap((event) => {
      const winner = event.markets.find(
        (m) => m.closedTime && (JSON.parse(m.outcomePrices) as string[])[0] === "1",
      );
      const result = winner && describe(winner.groupItemTitle);
      if (!result) return [];
      const decidedAt = decisionDate(bank, event);
      const meeting = {
        decidedAt,
        ...meetingLabels(bank, event, decidedAt, calendar),
        ...result,
        url: polymarketEventUrl(event.slug),
        path: meetingPath(bank, meetingKey(bank, decidedAt)),
      };
      return [{ meeting, winnerTitle: winner.groupItemTitle, event }];
    })
    .sort((a, b) => a.meeting.decidedAt.localeCompare(b.meeting.decidedAt));
}

type History = { title: string; history: PricePoint[] };

// Every outcome's daily prices for a settled meeting, and when its market resolved.
async function getHistories(event: GammaEvent) {
  const markets = event.markets.filter((m) => m.closedTime);
  const resolvedAt = Math.max(...markets.map((m) => parseClosedTime(m.closedTime!)));
  const histories: History[] = await Promise.all(
    markets.map(async (m) => ({
      title: m.groupItemTitle,
      history: await getDailyPrices((JSON.parse(m.clobTokenIds) as string[])[0]),
    })),
  );
  return { resolvedAt, histories };
}

// The leading outcome at a moment (unix seconds); null before the market opened.
function leaderAt(histories: History[], t: number) {
  let leader: { title: string; p: number } | null = null;
  for (const { title, history } of histories) {
    const snapshot = history.findLast((pt) => pt.t <= t);
    if (snapshot && (!leader || snapshot.p > leader.p)) leader = { title, p: snapshot.p };
  }
  return leader;
}

// The market's leading outcome at each horizon before a settled meeting; null before
// the market opened. Settled markets don't change, so this is asked for only once.
async function getCalls(event: GammaEvent) {
  "use cache";
  cacheLife("max");

  const { resolvedAt, histories } = await getHistories(event);
  return HORIZONS.map(({ seconds }) => leaderAt(histories, resolvedAt - seconds));
}

// How the odds moved before a decided meeting.
export type Odds = {
  // Each outcome's probability at each horizon (null before the market opened), the
  // most likely the day before first.
  outcomes: { label: string; won: boolean; odds: (number | null)[] }[];
  // The leading outcome on each day of the market until the day before, oldest first.
  // The last one is our forecast the day before.
  leaders: { t: number; label: string; p: number }[];
};

async function getOddsByTitle(event: GammaEvent) {
  "use cache";
  cacheLife("max");

  const { resolvedAt, histories } = await getHistories(event);
  const dayBefore = resolvedAt - 86_400;
  const days = [...new Set(histories.flatMap((h) => h.history.map((pt) => pt.t)))]
    .filter((t) => t <= dayBefore)
    .sort((a, b) => a - b);
  return {
    outcomes: histories.map(({ title, history }) => ({
      title,
      odds: HORIZONS.map(
        ({ seconds }) => history.findLast((pt) => pt.t <= resolvedAt - seconds)?.p ?? null,
      ),
    })),
    leaders: days.map((t) => ({ t, ...leaderAt(histories, t)! })),
  };
}

// The same price histories as the track record, so it costs no more requests. Outcomes
// that never got 1% are left out, unless they won.
export async function getOdds(s: Settled): Promise<Odds> {
  const { outcomes, leaders } = await getOddsByTitle(s.event);
  const label = (title: string) => describe(title)?.label ?? title;
  const last = (odds: (number | null)[]) => odds.at(-1) ?? 0;
  return {
    outcomes: outcomes
      .map(({ title, odds }) => ({ label: label(title), won: title === s.winnerTitle, odds }))
      .filter(({ won, odds }) => won || odds.some((p) => p !== null && p >= 0.01))
      .sort((a, b) => last(b.odds) - last(a.odds)),
    leaders: leaders.map(({ t, title, p }) => ({ t, label: label(title), p })),
  };
}

// One settled meeting with the market's forecast at each horizon. Meeting pages ask
// for theirs alone, so each costs a handful of requests, not the whole history.
export async function scoreMeeting(s: Settled): Promise<DecidedMeeting> {
  const leaders = await getCalls(s.event);
  const calls = leaders.map((leader) => leader?.title ?? null);
  return {
    meeting: s.meeting,
    winnerTitle: s.winnerTitle,
    calls,
    prices: leaders.map((leader) => leader?.p ?? null),
    forecast: calls.map((call) => (call === null ? null : describe(call))),
  };
}

// The last settled meetings, scored, oldest first. Only those the track record shows,
// so a build fetches as few price histories as it can.
async function getDecidedMeetings(bankId: BankId): Promise<DecidedMeeting[]> {
  "use cache";
  cacheLife("hours");

  return Promise.all((await getSettledMeetings(bankId)).slice(-MAX_MEETINGS).map(scoreMeeting));
}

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
export async function getAccuracy(bankId: BankId): Promise<Accuracy> {
  const valid = await getDecidedMeetings(bankId);

  return {
    horizons: HORIZONS.map(({ label }, i) => {
      const called = valid.filter((s) => s.calls[i] !== null);
      return {
        label,
        correct: called.filter((s) => s.calls[i] === s.winnerTitle).length,
        total: called.length,
      };
    }),
    meetings: valid.map((s) => s.meeting),
    backtest: backtest(valid),
    misses: valid.flatMap((s) =>
      s.calls.flatMap((call, i) =>
        call !== null && call !== s.winnerTitle
          ? [
              {
                ...s.meeting,
                horizon: HORIZONS[i].label,
                predicted: describe(call)?.label ?? call,
              },
            ]
          : [],
      ),
    ),
  };
}
