import type { Bank } from "@/lib/banks";
import { findMeeting, type CalendarMeeting } from "@/lib/calendars";
import { decisionMoment, type Direction } from "@/lib/polymarket";
import { zonedParts } from "@/lib/time";
import type { Meeting } from "@/lib/track-record";

// An upcoming meeting in a bank's list of dates.
export type MeetingDate = {
  label: string; // as the bank's calendar lists it, e.g. "December 7-8, 2026"
  month: string; // for a calendar page: "Dec", or "Jul–Aug" for a meeting over two months
  days: string; // "7–8", "31–1" or "17"
  decisionDay: string; // YYYY-MM-DD in the bank's time zone
  next: boolean; // the meeting the page forecasts
};

// A meeting's short label as a calendar page shows it: "Dec 7-8, 2026" → "Dec" over
// "7–8", "Jul 31-Aug 1, 2028" → "Jul–Aug" over "31–1", "Dec 17, 2026" → "Dec" over "17".
export function calendarPage(shortLabel: string) {
  const parts = shortLabel.match(/^([A-Z][a-z]+) (\d{1,2})(?:-(?:([A-Z][a-z]+) )?(\d{1,2}))?, \d{4}$/);
  if (!parts) return { month: "", days: shortLabel };
  const [, firstMonth, first, lastMonth, last] = parts;
  return {
    month: lastMonth ? `${firstMonth}–${lastMonth}` : firstMonth,
    days: last ? `${first}–${last}` : first,
  };
}

export type MeetingYear = { year: number; meetings: MeetingDate[] };

// The day of a moment in the bank's time zone, as YYYY-MM-DD.
const dayIn = (bank: Bank, moment: string | Date) =>
  new Date(moment).toLocaleDateString("en-CA", { timeZone: bank.timeZone });

const yearIn = (bank: Bank, moment: string | Date) => zonedParts(new Date(moment), bank.timeZone).year;

// When the decision of a meeting on this day is announced.
function announced(bank: Bank, decisionDay: string) {
  const [year, month, day] = decisionDay.split("-").map(Number);
  return new Date(decisionMoment(bank, year, month - 1, day));
}

// The bank's meetings still to come this year and next, as its calendar lists them, by
// year. Past ones are in the track record. Empty without the calendar.
export function meetingDates(
  bank: Bank,
  calendar: CalendarMeeting[],
  next: string | null, // when the forecast meeting's decision is announced, ISO
  now: Date,
): MeetingYear[] {
  const thisYear = yearIn(bank, now);
  const years = [thisYear, thisYear + 1];
  const upcoming = calendar
    .filter((m) => years.includes(Number(m.decisionDay.slice(0, 4))))
    .filter((m) => announced(bank, m.decisionDay) > now)
    .sort((a, b) => a.decisionDay.localeCompare(b.decisionDay));
  const forecast = next ? findMeeting(upcoming, next, bank.timeZone) : null;
  return years
    .map((year) => ({
      year,
      meetings: upcoming
        .filter((m) => m.decisionDay.startsWith(`${year}-`))
        .map((m) => ({
          label: m.label,
          ...calendarPage(m.shortLabel),
          decisionDay: m.decisionDay,
          next: m === forecast,
        })),
    }))
    .filter(({ meetings }) => meetings.length > 0);
}

export type LastDecision = {
  meeting: Meeting;
  year: number; // of the decision, in the bank's time zone
  yearOver: boolean; // that year has ended
  tally: string | null; // that year's decisions, e.g. "5 hikes and 2 holds"; null if just one
};

// "5 hikes and 2 holds", "6 holds, 1 hike and 1 cut": most frequent first.
export function tally(meetings: Pick<Meeting, "direction">[]): string {
  const counts = (["hike", "hold", "cut"] as Direction[])
    .map((direction) => ({
      direction,
      count: meetings.filter((m) => m.direction === direction).length,
    }))
    .filter(({ count }) => count > 0)
    .sort((a, b) => b.count - a.count)
    .map(({ direction, count }) => `${count} ${direction}${count === 1 ? "" : "s"}`);
  return counts.length > 1 ? `${counts.slice(0, -1).join(", ")} and ${counts.at(-1)}` : (counts[0] ?? "");
}

// The bank's latest decision, with how its year went so far. Null if there's none, or
// if the calendar shows a later meeting has been decided but isn't settled yet: the
// latest one known would then be out of date.
export function lastDecision(
  bank: Bank,
  calendar: CalendarMeeting[],
  decided: Meeting[],
  now: Date,
): LastDecision | null {
  const meeting = decided.at(-1);
  if (!meeting) return null;
  const day = dayIn(bank, meeting.decidedAt);
  const pending = calendar.some(
    (m) =>
      m.decisionDay > day &&
      !findMeeting([m], meeting.decidedAt, bank.timeZone) &&
      announced(bank, m.decisionDay) <= now,
  );
  if (pending) return null;
  const year = yearIn(bank, meeting.decidedAt);
  const thatYear = decided.filter((m) => yearIn(bank, m.decidedAt) === year);
  return {
    meeting,
    year,
    yearOver: year < yearIn(bank, now),
    tally: thatYear.length > 1 ? tally(thatYear) : null,
  };
}
