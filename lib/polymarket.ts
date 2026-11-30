import { cacheLife } from "next/cache";
import { BANKS, type Bank, type BankId } from "@/lib/banks";
import { calendarMeeting, findMeeting, officialCalendar } from "@/lib/calendars";
import { savedForecast } from "@/lib/saved";
import { MONTHS, zonedParts, zonedTime } from "@/lib/time";

const GAMMA_API = "https://gamma-api.polymarket.com";
// Referral code for links visitors follow to polymarket.com, never sent to the APIs.
const AFFILIATE_CODE = "nextratedecision";

// Long enough for a slow day, short enough that a page never waits on a dead connection.
const TIMEOUT_MS = 5000;

export const polymarketFetch = (url: string) =>
  fetch(url, { signal: AbortSignal.timeout(TIMEOUT_MS) });

export const polymarketEventUrl = (slug: string) =>
  `https://polymarket.com/event/${slug}?via=${AFFILIATE_CODE}`;

// Only the Gamma API fields we read.
type GammaMarket = {
  groupItemTitle: string;
  closed: boolean;
  outcomePrices: string; // JSON string: ["yesPrice", "noPrice"]
};

type GammaEvent = {
  slug: string;
  title: string;
  description: string;
  endDate: string;
  markets: GammaMarket[];
};

export type Direction = "cut" | "hold" | "hike";

type Bucket = {
  label: string;
  direction: Direction;
  summary: string; // completes "…is expected to <summary>"
};

export type Decision = {
  bankId: BankId;
  meetingLabel: string; // dates from the bank's calendar, e.g. "October 27-28, 2026"
  meetingShortLabel: string; // "Oct 27-28, 2026"
  announcementDate: string; // ISO, when the decision is released
  implied: Bucket & { probability: number; price: number }; // price: its raw YES price
  url: string;
  updatedAt: string;
  stale?: boolean; // Polymarket didn't answer: this is the last forecast we got, from updatedAt
  checkedAt?: string; // when a stale forecast was last served; updatedAt is older
};

const BUCKETS: Record<string, Bucket> = {
  "50+ bps decrease": {
    label: "Cut 50+ bps",
    direction: "cut",
    summary: "cut interest rates by 50 basis points or more",
  },
  "25 bps decrease": {
    label: "Cut 25 bps",
    direction: "cut",
    summary: "cut interest rates by 25 basis points",
  },
  "No change": {
    label: "Hold",
    direction: "hold",
    summary: "hold interest rates steady",
  },
  "25 bps increase": {
    label: "Hike 25 bps",
    direction: "hike",
    summary: "raise interest rates by 25 basis points",
  },
  "50+ bps increase": {
    label: "Hike 50+ bps",
    direction: "hike",
    summary: "raise interest rates by 50 basis points or more",
  },
  // Some markets only ask for the direction (the RBA's early 2026 markets).
  Decrease: { label: "Cut", direction: "cut", summary: "cut interest rates" },
  "No Change": { label: "Hold", direction: "hold", summary: "hold interest rates steady" },
  Increase: { label: "Hike", direction: "hike", summary: "raise interest rates" },
};

// When a bank announces the decision on a given day (month is 0-based).
export const decisionMoment = (bank: Bank, year: number, month: number, day: number) =>
  zonedTime(
    bank.timeZone,
    year,
    month,
    day,
    bank.announcement.hour,
    bank.announcement.minute,
  ).toISOString();

// Descriptions read "...meeting scheduled for October 27-28, 2026 ..." (Fed, ECB),
// "...scheduled for November 5, 2026 ..." (BoE) or "...scheduled to be released on
// October 30, 2026" (BoJ). The decision comes on the last day.
// Used when the bank's own calendar doesn't list the meeting.
export function meetingFromDescription(bank: Bank, description: string) {
  const match = description.match(
    /scheduled (?:for|to be released on) ([A-Z][a-z]+) (\d{1,2})(?:-(\d{1,2}))?, (\d{4})/,
  );
  if (!match || !MONTHS.includes(match[1])) return null;
  const [, monthName, first, last, yearText] = match;
  const [year, month] = [Number(yearText), MONTHS.indexOf(monthName)];
  const lastDay = Number(last ?? first);
  return {
    announcementDate: decisionMoment(bank, year, month, lastDay),
    meeting: last
      ? calendarMeeting(year, month, lastDay, month, Number(first))
      : calendarMeeting(year, month, lastDay),
  };
}

function decisionDate(bank: Bank, event: GammaEvent) {
  const parsed = meetingFromDescription(bank, event.description)?.announcementDate;
  if (parsed) return parsed;
  // Open events end late on the decision day (03:59 UTC the next day for the Fed,
  // 23:59 UTC for the BoE): in New York time that is always the decision day.
  const p = zonedParts(new Date(event.endDate), "America/New_York");
  return decisionMoment(bank, p.year, p.month - 1, p.day);
}

// Formats a decision day the way the bank's calendar would, e.g. "November 5, 2026".
const dayLabel = (bank: Bank, iso: string, month: "long" | "short" = "long") =>
  new Date(iso).toLocaleDateString("en-US", {
    month,
    day: "numeric",
    year: "numeric",
    timeZone: bank.timeZone,
  });

// The bank's next decision, or the last one we got if Polymarket doesn't answer, even if
// its meeting has passed since: the page says so (see decisionIsOut), as the last forecast
// is better than no data. It's asked for again soon either way. Nothing else may throw inside "use cache": Next.js
// reports it even if caught (see calendarUnavailable), and it would fail the page and
// the whole build.
export async function getNextDecision(bankId: BankId): Promise<Decision> {
  "use cache";
  cacheLife("minutes");

  try {
    return await fetchNextDecision(bankId);
  } catch (error) {
    const last = savedForecast(bankId);
    if (!last) throw error;
    console.warn(`${error instanceof Error ? error.message : error}; showing the last forecast`);
    return { ...last, stale: true, checkedAt: new Date().toISOString() };
  }
}

export async function fetchNextDecision(bankId: BankId): Promise<Decision> {
  const bank = BANKS[bankId];
  const params = new URLSearchParams({
    series_slug: bank.polymarket.seriesSlug,
    closed: "false",
    order: "endDate",
    ascending: "true",
    limit: "5",
  });
  const res = await polymarketFetch(`${GAMMA_API}/events?${params}`);
  if (!res.ok) throw new Error(`Polymarket API responded ${res.status}`);

  // An event can stay open for a while after its markets resolve, so skip to
  // the first meeting that still has live markets.
  const event = ((await res.json()) as GammaEvent[]).find((e) =>
    e.markets.some((m) => !m.closed),
  );
  if (!event) throw new Error(`No open ${bank.committee} market found on Polymarket`);

  const outcomes = event.markets
    .filter((m) => m.groupItemTitle in BUCKETS)
    .map((m) => ({
      bucket: BUCKETS[m.groupItemTitle],
      price: Number((JSON.parse(m.outcomePrices) as string[])[0]),
    }));
  const total = outcomes.reduce((sum, o) => sum + o.price, 0) || 1;
  // The implied decision is the outcome with the highest YES price.
  const top = outcomes.reduce((best, o) => (o.price > best.price ? o : best));

  const announcementDate = decisionDate(bank, event);
  // Show the meeting as the bank's calendar lists it (its saved copy if its site can't be
  // read), then as the market's description does, then just the decision day.
  const calendar = await officialCalendar(bank);
  const meeting =
    findMeeting(calendar, announcementDate, bank.timeZone) ??
    meetingFromDescription(bank, event.description)?.meeting;

  return {
    bankId,
    meetingLabel: meeting?.label ?? dayLabel(bank, announcementDate),
    meetingShortLabel: meeting?.shortLabel ?? dayLabel(bank, announcementDate, "short"),
    announcementDate,
    implied: { ...top.bucket, probability: top.price / total, price: top.price },
    url: polymarketEventUrl(event.slug),
    updatedAt: new Date().toISOString(),
  };
}
