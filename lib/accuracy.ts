import { cacheLife } from "next/cache";
import { BANKS, type Bank, type BankId } from "@/lib/banks";
import { findMeeting, type CalendarMeeting } from "@/lib/calendars";
import { meetingKey, meetingPath } from "@/lib/meeting-path";
import {
  meetingFromDescription,
  decisionMoment,
  polymarketEventUrl,
  polymarketFetch,
} from "@/lib/polymarket";
import type { Odds } from "@/lib/odds";
import { savedMeetings, type SavedMeeting } from "@/lib/saved";
import { HORIZONS, type Call, type DecidedMeeting, type Meeting } from "@/lib/track-record";

export { HORIZONS, WEEK_BEFORE, type Meeting } from "@/lib/track-record";

const GAMMA_API = "https://gamma-api.polymarket.com";
// Price histories. The CLOB API used to serve them, until December 2026: it now answers 410.
const DATA_API = "https://data-api.polymarket.com";

// The most recent meetings a visitor can count in the track record, so a page never asks
// for more price histories than this.
const MAX_MEETINGS = 100;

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

// Bucket titles changed over time ("No Change", "25+ bps increase", "75+ bps decrease",
// and in 2023 "0 bps increase?" for a hold and "25 bps increase after May meeting?").
export function describe(title: string): Call | null {
  if (/no change|^0 bps/i.test(title)) return { label: "Hold", direction: "hold" };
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

// Every resolved market. Filters for single old markets are only worth asking when
// there's no saved copy of them, so pages leave them out (see lib/saved.ts).
async function getResolvedEvents(bank: Bank, withOldMarkets: boolean) {
  const bySlug = new Map<string, GammaEvent>();
  const filters = bank.polymarket.history.filter((f) => withOldMarkets || !f.slug);
  for (const filter of filters) {
    for (let offset = 0; offset < 1000; offset += 100) {
      const params = new URLSearchParams({
        ...filter,
        closed: "true",
        limit: "100",
        offset: String(offset),
      });
      const res = await polymarketFetch(`${GAMMA_API}/events?${params}`);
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

// One page of the Data API's price history: oldest first, with a cursor to the next page.
type PricesPage = {
  data: { timestamp: number; price: number }[];
  pagination?: { has_more?: boolean; next_cursor?: string | null };
};

const toPricePoints = (page: PricesPage): PricePoint[] =>
  page.data.map(({ timestamp, price }) => ({ t: timestamp, p: price }));

// A market's price at midnight UTC each day, until it settled. Only asked for settled
// markets, whose history no longer changes; null if it can't be read, and it's asked for
// again soon.
async function getDailyPrices(tokenId: string): Promise<PricePoint[] | null> {
  "use cache";

  const points: PricePoint[] = [];
  let cursor: string | null | undefined;
  try {
    do {
      // Full history only comes at 12-hour buckets or wider: daily, as the saved data has.
      const params = new URLSearchParams({
        token_id: tokenId,
        interval: "max",
        bucket_seconds: "86400",
      });
      if (cursor) params.set("cursor", cursor);
      const res = await limited(() => polymarketFetch(`${DATA_API}/v2/prices-history?${params}`));
      if (!res.ok) throw new Error(`Polymarket Data API responded ${res.status}`);
      const page = (await res.json()) as PricesPage;
      points.push(...toPricePoints(page));
      cursor = page.pagination?.has_more ? page.pagination.next_cursor : null;
    } while (cursor);
    cacheLife("max");
    return points;
  } catch (error) {
    console.warn(`${error instanceof Error ? error.message : error}; leaving out a price history`);
    cacheLife("minutes");
    return null;
  }
}

// A settled meeting's result, and either its saved copy or the market behind it.
export type Settled = {
  meeting: Meeting;
  winnerTitle: string;
  saved?: SavedMeeting;
  event?: GammaEvent;
};

// Every settled meeting Polymarket lists, with its result, oldest first: a few requests,
// without the price histories. It throws if Polymarket doesn't answer.
export async function fetchSettledMeetings(bankId: BankId, withOldMarkets = false): Promise<Settled[]> {
  const bank = BANKS[bankId];
  const [events, calendar] = await Promise.all([
    getResolvedEvents(bank, withOldMarkets),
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

// When a settled meeting's market closed, in unix seconds; 0 for a saved copy.
export const settledAt = (s: Settled) =>
  Math.max(0, ...(s.event?.markets ?? []).filter((m) => m.closedTime).map((m) => parseClosedTime(m.closedTime!)));

// Every settled meeting, oldest first: the saved ones, and any newer ones Polymarket
// lists. If it doesn't answer, the saved ones are all there is until it does.
export async function getSettledMeetings(bankId: BankId): Promise<Settled[]> {
  "use cache";

  const saved: Settled[] = savedMeetings(bankId).map((m) => ({
    meeting: m.meeting,
    winnerTitle: m.winnerTitle,
    saved: m,
  }));
  const known = new Set(saved.map((s) => s.meeting.decidedAt));
  try {
    const newer = (await fetchSettledMeetings(bankId)).filter((s) => !known.has(s.meeting.decidedAt));
    cacheLife("hours");
    return [...saved, ...newer].sort((a, b) => a.meeting.decidedAt.localeCompare(b.meeting.decidedAt));
  } catch (error) {
    console.warn(`${error instanceof Error ? error.message : error}; showing saved meetings only`);
    cacheLife("minutes");
    return saved;
  }
}

type History = { title: string; history: PricePoint[] };

// Every outcome's daily prices for a settled meeting, and when its market resolved; null
// if any of them can't be read.
async function getHistories(event: GammaEvent) {
  const markets = event.markets.filter((m) => m.closedTime);
  const resolvedAt = Math.max(...markets.map((m) => parseClosedTime(m.closedTime!)));
  const prices = await Promise.all(
    markets.map((m) => getDailyPrices((JSON.parse(m.clobTokenIds) as string[])[0])),
  );
  if (prices.some((history) => history === null)) return null;
  const histories: History[] = markets.map((m, i) => ({
    title: m.groupItemTitle,
    history: prices[i]!,
  }));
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
// the market opened. All of it null if the prices can't be read, and it's asked for again
// soon. Settled markets don't change, so otherwise this is asked for only once.
export async function getCalls(event: GammaEvent) {
  "use cache";

  const read = await getHistories(event);
  if (!read) {
    cacheLife("minutes");
    return null;
  }
  cacheLife("max");
  const { resolvedAt, histories } = read;
  return HORIZONS.map(({ seconds }) => leaderAt(histories, resolvedAt - seconds));
}

export type { Odds };

async function getOddsByTitle(event: GammaEvent) {
  "use cache";

  const read = await getHistories(event);
  if (!read) {
    cacheLife("minutes");
    return null;
  }
  cacheLife("max");
  const { resolvedAt, histories } = read;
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
// that never got 1% are left out, unless they won. Null if the prices can't be read.
export async function getOdds(s: Settled): Promise<Odds | null> {
  if (s.saved) return s.saved.odds;
  const read = await getOddsByTitle(s.event!);
  if (!read) return null;
  const { outcomes, leaders } = read;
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

// Settled meetings to add to the saved data, and what stopped others from being added.
// Saved meetings are never rewritten, so one is only saved when complete: with the bank's
// calendar for its official dates, and all its price histories. If not, the next run tries
// again, and until then pages read it from Polymarket.
export async function meetingsToSave(bankId: BankId, known: Set<string>) {
  const meetings: SavedMeeting[] = [];
  const failures: string[] = [];
  const calendar = await BANKS[bankId].calendar().catch(() => []);
  for (const settled of await fetchSettledMeetings(bankId, true)) {
    if (known.has(settled.meeting.decidedAt)) continue;
    const { path } = settled.meeting;
    if (calendar.length === 0) {
      failures.push(`${path}: the bank's calendar is unavailable`);
      continue;
    }
    const odds = await getOdds(settled);
    if (!odds || !(await getCalls(settled.event!))) {
      failures.push(`${path}: price history unavailable`);
      continue;
    }
    meetings.push({ ...(await scoreMeeting(settled)), odds });
  }
  return { meetings, failures };
}

// One settled meeting with the market's forecast at each horizon. Meeting pages ask
// for theirs alone, so each costs a handful of requests, not the whole history.
export async function scoreMeeting(s: Settled): Promise<DecidedMeeting> {
  if (s.saved) {
    // The odds are only for the meeting's own page: pages send this on to the browser.
    const { meeting, winnerTitle, calls, prices, forecast } = s.saved;
    return { meeting, winnerTitle, calls, prices, forecast };
  }
  const leaders = (await getCalls(s.event!)) ?? HORIZONS.map(() => null);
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

// Every past meeting a visitor can count, oldest first; what they add up to is worked
// out on the page (lib/track-record.ts), for the number of meetings picked.
export const getAccuracy = getDecidedMeetings;
