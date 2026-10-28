import { getSettledMeetings, HORIZONS, scoreMeeting, type Meeting } from "@/lib/accuracy";
import { BANKS, type BankId } from "@/lib/banks";
import { getNextDecision, type Decision, type Direction } from "@/lib/polymarket";
import { meetingKey } from "@/lib/meeting-path";

// The forecast shown on a decided meeting's page: the market's leading outcome
// the day before, as in the accuracy section.
const DAY_BEFORE = HORIZONS.findIndex((h) => h.seconds === 86_400);

export type MeetingPage =
  // The bank's next meeting: the page shows the live forecast, like the bank's page.
  | { status: "upcoming"; decision: Decision }
  // Announced, but Polymarket hasn't settled the market yet.
  | { status: "pending" }
  | {
      status: "decided";
      meeting: Meeting;
      forecast: { label: string; direction: Direction } | null; // null: no market the day before
    };

export async function getMeeting(bankId: BankId, key: string): Promise<MeetingPage | null> {
  const bank = BANKS[bankId];
  // Past meetings first: their pages then don't depend on the live forecast, so they
  // and their share images are refreshed hourly rather than every minute.
  const settled = await getSettledMeetings(bankId);
  // Two meetings in one month (an emergency cut) share a page: it shows the later one.
  const match = settled.findLast((m) => meetingKey(bank, m.meeting.decidedAt) === key);
  if (match) {
    const { meeting, forecast } = await scoreMeeting(match);
    return { status: "decided", meeting, forecast: forecast[DAY_BEFORE] };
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
