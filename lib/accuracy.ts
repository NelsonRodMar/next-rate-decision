import { cacheLife } from "next/cache";
import { BANKS, type Bank, type BankId } from "@/lib/banks";
import { findMeeting, type CalendarMeeting } from "@/lib/calendars";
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
const HORIZONS = [
  { label: "1 month before", seconds: 30 * 86_400 },
  { label: "1 week before", seconds: 7 * 86_400 },
  { label: "1 day before", seconds: 86_400 },
];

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
  label: string; // e.g. "Cut 25 bps"
  direction: Direction;
  url: string; // the meeting's market on Polymarket
};

export type Miss = Meeting & { horizon: string; predicted: string };

export type Accuracy = {
  horizons: { label: string; correct: number; total: number }[];
  meetings: Meeting[]; // oldest first
  misses: Miss[];
};

// Bucket titles changed over time ("No Change", "25+ bps increase", "75+ bps decrease"...).
function describe(title: string): { label: string; direction: Direction } | null {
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

// The bank's own dates for the meeting. Calendars that only list upcoming meetings
// (Bank of England, ECB) fall back to the dates in the market's description, then
// to the decision day.
function meetingLabel(
  bank: Bank,
  event: GammaEvent,
  decidedAt: string,
  calendar: CalendarMeeting[],
) {
  return (
    findMeeting(calendar, decidedAt, bank.timeZone)?.shortLabel ??
    meetingFromDescription(bank, event.description)?.meeting.shortLabel ??
    new Date(decidedAt).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      timeZone: bank.timeZone,
    })
  );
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

async function getDailyPrices(tokenId: string): Promise<PricePoint[]> {
  const params = new URLSearchParams({
    market: tokenId,
    interval: "max",
    fidelity: "1440",
  });
  const res = await fetch(`${CLOB_API}/prices-history?${params}`);
  if (!res.ok) throw new Error(`Polymarket CLOB responded ${res.status}`);
  return ((await res.json()) as { history: PricePoint[] }).history;
}

// Did the market's leading outcome match the result? Mirrors Polymarket's accuracy methodology.
export async function getAccuracy(bankId: BankId): Promise<Accuracy> {
  "use cache";
  cacheLife("days");

  const bank = BANKS[bankId];
  const [events, calendar] = await Promise.all([
    getResolvedEvents(bank),
    // Labels fall back to the decision day if the bank's site is unreachable.
    bank.calendar().catch(() => []),
  ]);
  const scored = await Promise.all(
    events.map(async (event) => {
      const markets = event.markets.filter((m) => m.closedTime);
      const winner = markets.find(
        (m) => (JSON.parse(m.outcomePrices) as string[])[0] === "1",
      );
      const result = winner && describe(winner.groupItemTitle);
      if (!result) return null;

      const resolvedAt = Math.max(
        ...markets.map((m) => parseClosedTime(m.closedTime!)),
      );
      const histories = await Promise.all(
        markets.map(async (m) => ({
          title: m.groupItemTitle,
          history: await getDailyPrices(
            (JSON.parse(m.clobTokenIds) as string[])[0],
          ),
        })),
      );

      const calls = HORIZONS.map(({ seconds }) => {
        let leader: { title: string; p: number } | null = null;
        for (const { title, history } of histories) {
          const snapshot = history.findLast((pt) => pt.t <= resolvedAt - seconds);
          if (snapshot && (!leader || snapshot.p > leader.p)) {
            leader = { title, p: snapshot.p };
          }
        }
        return leader?.title ?? null; // null: market didn't exist yet
      });

      const decidedAt = decisionDate(bank, event);
      return {
        meeting: {
          decidedAt,
          meetingLabel: meetingLabel(bank, event, decidedAt, calendar),
          ...result,
          url: polymarketEventUrl(event.slug),
        },
        winnerTitle: winner.groupItemTitle,
        calls,
      };
    }),
  );

  const valid = scored
    .filter((s) => s !== null)
    .sort((a, b) => a.meeting.decidedAt.localeCompare(b.meeting.decidedAt))
    .slice(-MAX_MEETINGS);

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
