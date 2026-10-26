import { cacheLife } from "next/cache";

const GAMMA_API = "https://gamma-api.polymarket.com";

// Only the Gamma API fields we read.
type GammaMarket = {
  groupItemTitle: string;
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
  meetingLabel: string; // e.g. "October 27-28, 2026"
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

// Event descriptions read "...meeting scheduled for October 27-28, 2026 ...".
function parseMeeting(event: GammaEvent) {
  const match = event.description.match(
    /scheduled for ([A-Z][a-z]+) (\d{1,2})(?:-(\d{1,2}))?, (\d{4})/,
  );
  if (!match) {
    return { meetingLabel: event.title, announcementDate: event.endDate };
  }
  const [label, month, firstDay, lastDay, year] = match;
  return {
    meetingLabel: label.replace("scheduled for ", ""),
    // FOMC statements are released at 2:00pm ET on the last day of the meeting.
    announcementDate: new Date(
      `${month} ${lastDay ?? firstDay}, ${year} 14:00 GMT-0400`,
    ).toISOString(),
  };
}

export async function getNextFedDecision(): Promise<FedDecision> {
  "use cache";
  cacheLife("minutes");

  const params = new URLSearchParams({
    series_slug: "fomc",
    closed: "false",
    order: "endDate",
    ascending: "true",
    limit: "1",
  });
  const res = await fetch(`${GAMMA_API}/events?${params}`);
  if (!res.ok) throw new Error(`Polymarket API responded ${res.status}`);

  const [event] = (await res.json()) as GammaEvent[];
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

  return {
    ...parseMeeting(event),
    implied: { ...top.bucket, probability: top.price / total },
    url: `https://polymarket.com/event/${event.slug}`,
    updatedAt: new Date().toISOString(),
  };
}
