import {
  getOdds,
  getSettledMeetings,
  HORIZONS,
  scoreMeeting,
  type Meeting,
  type Odds,
} from "@/lib/accuracy";
import { BANKS, type Bank, type BankId } from "@/lib/banks";
import { getNextDecision, type Decision, type Direction } from "@/lib/polymarket";
import { meetingKey } from "@/lib/meeting-path";
import { zonedParts } from "@/lib/time";

// The forecast shown on a decided meeting's page: the market's leading outcome
// a week before, as in the accuracy section.
const WEEK_BEFORE = HORIZONS.findIndex((h) => h.seconds === 7 * 86_400);
const DAY_BEFORE = HORIZONS.findIndex((h) => h.seconds === 86_400);

export type MeetingPage =
  // The bank's next meeting: the page shows the live forecast, like the bank's page.
  | { status: "upcoming"; decision: Decision }
  // Announced, but Polymarket hasn't settled the market yet.
  | { status: "pending" }
  | {
      status: "decided";
      meeting: Meeting;
      forecast: { label: string; direction: Direction } | null; // null: no market a week before
      odds: Odds | null; // null if the price histories can't be read
    };

export async function getMeeting(bankId: BankId, key: string): Promise<MeetingPage | null> {
  const bank = BANKS[bankId];
  // Past meetings first: their pages then don't depend on the live forecast, so they
  // and their share images are refreshed hourly rather than every minute.
  const settled = await getSettledMeetings(bankId);
  // Two meetings in one month (an emergency cut) share a page: it shows the later one.
  const match = settled.findLast((m) => meetingKey(bank, m.meeting.decidedAt) === key);
  if (match) {
    const [{ meeting, forecast }, odds] = await Promise.all([
      scoreMeeting(match),
      getOdds(match).catch(() => null),
    ]);
    return { status: "decided", meeting, forecast: forecast[WEEK_BEFORE], odds };
  }
  const last = settled.at(-1);
  if (last && key < meetingKey(bank, last.meeting.decidedAt)) return null;

  const next = await getNextDecision(bankId);
  const nextKey = meetingKey(bank, next.announcementDate);
  if (key === nextKey) return { status: "upcoming", decision: next };
  if (key > nextKey) return null;
  // Between the last settled meeting and the next one: just decided, not settled yet,
  // as long as the bank's calendar has a meeting that month.
  const calendar = await bank.calendar().catch(() => []);
  return calendar.some((m) => m.decisionDay.startsWith(key)) ? { status: "pending" } : null;
}

// Completes "The Federal Reserve …": "held interest rates steady",
// "cut interest rates by 25 basis points".
export function resultSummary({ label, direction }: { label: string; direction: Direction }) {
  if (direction === "hold") return "held interest rates steady";
  const bps = label.match(/(\d+)(\+?) bps/);
  const by = bps ? ` by ${bps[1]} basis points${bps[2] ? " or more" : ""}` : "";
  return `${direction === "cut" ? "cut" : "raised"} interest rates${by}`;
}

const percent = (p: number) => `${Math.round(p * 100)}%`;

// "A month before the decision, Hold was the favorite at 75%. Hike 25 bps took the lead
// on September 6, 2026, 10 days before the decision, and was at 88% the day before."
// It starts a month before, like the track record: a new market's first prices are noise.
// Empty without price history.
export function oddsStory(bank: Bank, odds: Odds, decidedAt: string): string[] {
  const last = odds.leaders.at(-1);
  if (!last) return [];
  // The day before is the last day; a month before is 29 days earlier.
  const monthBefore = last.t - HORIZONS[0].seconds + 86_400;
  const atMonthBefore = odds.leaders.findLast((l) => l.t <= monthBefore);
  const leaders = [
    ...(atMonthBefore ? [atMonthBefore] : []),
    ...odds.leaders.filter((l) => l.t > monthBefore),
  ];
  const first = leaders[0];
  // Days since 1970 in the bank's time zone, to count days between two dates.
  const calendarDay = (moment: string | number) => {
    const { year, month, day } = zonedParts(new Date(moment), bank.timeZone);
    return Date.UTC(year, month - 1, day) / 86_400_000;
  };
  const day = (t: number) =>
    new Date(t * 1000).toLocaleDateString("en-US", {
      month: "long",
      day: "numeric",
      year: "numeric",
      timeZone: bank.timeZone,
    });

  const story = [
    `${atMonthBefore ? "A month before the decision" : `When the market opened on ${day(first.t)}`}, ${first.label} was the favorite at ${percent(first.p)}.`,
  ];
  // Where the day before's favorite took the lead for the last time.
  let from = leaders.length - 1;
  while (from > 0 && leaders[from - 1].label === last.label) from--;
  if (from === 0) {
    story.push(`It stayed the favorite, and was at ${percent(last.p)} the day before.`);
  } else {
    const days = Math.max(1, calendarDay(decidedAt) - calendarDay(leaders[from].t * 1000));
    const when = `on ${day(leaders[from].t)}, ${days} ${days === 1 ? "day" : "days"} before the decision, and was at ${percent(last.p)} the day before`;
    story.push(
      first.label === last.label
        ? `It lost the lead for a while, took it back ${when}.`
        : `${last.label} took the lead ${when}.`,
    );
  }
  const result = odds.outcomes.find((o) => o.won);
  const resultOdds = result?.odds[DAY_BEFORE];
  if (result && result.label !== last.label && resultOdds != null) {
    story.push(`The result, ${result.label}, was at ${percent(resultOdds)} the day before.`);
  }
  return story;
}
