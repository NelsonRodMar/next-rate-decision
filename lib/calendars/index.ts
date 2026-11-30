import { cacheLife } from "next/cache";
import type { Bank } from "@/lib/banks";
import { savedCalendar } from "@/lib/saved";
import { SITE_NAME, SITE_URL } from "@/lib/site";
import { MONTHS } from "@/lib/time";

// Loads a page of a central bank's site, saying who is asking. Some sites block Node's
// default "node" user agent (the RBA's returns 403 to it).
export const fetchCalendarPage = (url: string) =>
  fetch(url, {
    headers: { "User-Agent": `${SITE_NAME} (+${SITE_URL})` },
    signal: AbortSignal.timeout(5000),
  });

// When a bank's site can't be read, pages show the decision day instead of the official
// dates, and the next request tries again soon. Throwing instead would fail the page,
// and the whole build: Next.js reports any error thrown inside "use cache", even caught.
export function calendarUnavailable(error: unknown): CalendarMeeting[] {
  console.warn(`${error instanceof Error ? error.message : error}; showing decision days instead`);
  cacheLife("minutes");
  return [];
}

// What a reader found, if anything. A page that answers without a single meeting is
// something else, such as a page blocking the request: it counts as unavailable, so it's
// logged and asked for again soon instead of being kept for days.
export function listed(meetings: CalendarMeeting[], source: string) {
  if (meetings.length === 0) throw new Error(`${source} lists no meetings`);
  return meetings;
}

// The bank's calendar from its own site, or, while that can't be read, the copy the daily
// update saved from it (scripts/update-polymarket.mts), so the dates stay official.
export async function officialCalendar(bank: Bank): Promise<CalendarMeeting[]> {
  const live = await bank.calendar().catch(() => []);
  return live.length > 0 ? live : savedCalendar(bank.id);
}

// A scheduled meeting as the central bank's official calendar lists it.
export type CalendarMeeting = {
  label: string; // e.g. "September 15-16, 2026", "April 30-May 1, 2024" or "November 5, 2026"
  shortLabel: string; // "Sep 15-16, 2026"
  decisionDay: string; // YYYY-MM-DD, the day the decision is announced
};

const isoDay = (year: number, month: number, day: number) =>
  `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;

// Months are 0-based; firstDay/firstMonth are omitted for one-day meetings.
export function calendarMeeting(
  year: number,
  endMonth: number,
  lastDay: number,
  firstMonth = endMonth,
  firstDay?: number,
): CalendarMeeting {
  const format = (name: (month: number) => string) => {
    if (firstDay === undefined) return `${name(endMonth)} ${lastDay}, ${year}`;
    return firstMonth === endMonth
      ? `${name(firstMonth)} ${firstDay}-${lastDay}, ${year}`
      : `${name(firstMonth)} ${firstDay}-${name(endMonth)} ${lastDay}, ${year}`;
  };
  return {
    label: format((m) => MONTHS[m]),
    shortLabel: format((m) => MONTHS[m].slice(0, 3)),
    decisionDay: isoDay(year, endMonth, lastDay),
  };
}

// "Sep", "September" or "Sept" → 0-based month, -1 if unknown.
export const monthIndex = (name: string) =>
  MONTHS.findIndex((m) => m.startsWith(name.trim().slice(0, 3)));

// The calendar meeting whose decision falls on (or within a few days of) this moment.
export function findMeeting(
  calendar: CalendarMeeting[],
  decidedAt: string,
  timeZone: string,
) {
  const day = new Date(decidedAt).toLocaleDateString("en-CA", { timeZone }); // YYYY-MM-DD
  const daysApart = (m: CalendarMeeting) =>
    Math.abs(Date.parse(m.decisionDay) - Date.parse(day)) / 86_400_000;
  const closest = calendar.reduce<CalendarMeeting | null>(
    (best, m) => (!best || daysApart(m) < daysApart(best) ? m : best),
    null,
  );
  return closest && daysApart(closest) <= 3 ? closest : null;
}
