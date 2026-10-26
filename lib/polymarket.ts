import { cacheLife } from "next/cache";
import { findMeeting, getFomcCalendar } from "@/lib/fed-calendar";

const GAMMA_API = "https://gamma-api.polymarket.com";
// Referral code for links visitors follow to polymarket.com, never sent to the APIs.
const AFFILIATE_CODE = "nextratedecision";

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
  summary: string; // completes "...expect the Fed to <summary>"
};

export type FedDecision = {
  meetingLabel: string; // dates from the Fed calendar, e.g. "October 27-28, 2026"
  announcementDate: string; // ISO, when the FOMC statement is released
  implied: Bucket & { probability: number };
  url: string;
  updatedAt: string;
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
};

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

const easternParts = new Intl.DateTimeFormat("en-US", {
  timeZone: "America/New_York",
  hourCycle: "h23",
  year: "numeric",
  month: "numeric",
  day: "numeric",
  hour: "numeric",
  minute: "numeric",
});

// Calendar date and hour in New York as a Date, honoring EST (UTC-5) vs EDT (UTC-4).
function easternTime(year: number, month: number, day: number, hour: number) {
  const guess = Date.UTC(year, month, day, hour);
  const parts = Object.fromEntries(
    easternParts.formatToParts(guess).map((p) => [p.type, Number(p.value)]),
  );
  const wallClock = Date.UTC(
    parts.year,
    parts.month - 1,
    parts.day,
    parts.hour,
    parts.minute,
  );
  return new Date(guess + (guess - wallClock));
}

// FOMC statements are released at 2:00pm ET on the last day of the meeting.
export function fomcMeeting(year: number, month: number, day: number) {
  return {
    meetingLabel: `${MONTHS[month]} ${day}, ${year}`,
    announcementDate: easternTime(year, month, day, 14).toISOString(),
  };
}

// Event descriptions read "...meeting scheduled for October 27-28, 2026 ...".
// The decision is announced on the meeting's last day.
export function meetingFromDescription(description: string) {
  const match = description.match(
    /scheduled for ([A-Z][a-z]+) (\d{1,2})(?:-(\d{1,2}))?, (\d{4})/,
  );
  if (!match || !MONTHS.includes(match[1])) return null;
  const [, month, firstDay, lastDay, year] = match;
  return fomcMeeting(Number(year), MONTHS.indexOf(month), Number(lastDay ?? firstDay));
}

function parseMeeting(event: GammaEvent) {
  const parsed = meetingFromDescription(event.description);
  if (parsed) return parsed;
  // Open events end at 11:59pm ET on the decision day.
  const parts = Object.fromEntries(
    easternParts
      .formatToParts(new Date(event.endDate))
      .map((p) => [p.type, Number(p.value)]),
  );
  return fomcMeeting(parts.year, parts.month - 1, parts.day);
}

export async function getNextFedDecision(): Promise<FedDecision> {
  "use cache";
  cacheLife("minutes");

  const params = new URLSearchParams({
    series_slug: "fomc",
    closed: "false",
    order: "endDate",
    ascending: "true",
    limit: "5",
  });
  const res = await fetch(`${GAMMA_API}/events?${params}`);
  if (!res.ok) throw new Error(`Polymarket API responded ${res.status}`);

  // An event can stay open for a while after its markets resolve, so skip to
  // the first meeting that still has live markets.
  const event = ((await res.json()) as GammaEvent[]).find((e) =>
    e.markets.some((m) => !m.closed),
  );
  if (!event) throw new Error("No open FOMC market found on Polymarket");

  const outcomes = event.markets
    .filter((m) => m.groupItemTitle in BUCKETS)
    .map((m) => ({
      bucket: BUCKETS[m.groupItemTitle],
      price: Number((JSON.parse(m.outcomePrices) as string[])[0]),
    }));
  const total = outcomes.reduce((sum, o) => sum + o.price, 0) || 1;
  // The implied decision is the outcome with the highest YES price.
  const top = outcomes.reduce((best, o) => (o.price > best.price ? o : best));

  const meeting = parseMeeting(event);
  // Show the meeting as the Fed lists it; the decision day if its site is unreachable.
  const calendar = await getFomcCalendar().catch(() => []);
  const fedMeeting = findMeeting(calendar, meeting.announcementDate);
  if (fedMeeting) meeting.meetingLabel = fedMeeting.label;

  return {
    ...meeting,
    implied: { ...top.bucket, probability: top.price / total },
    url: polymarketEventUrl(event.slug),
    updatedAt: new Date().toISOString(),
  };
}
