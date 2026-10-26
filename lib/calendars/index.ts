import { MONTHS } from "@/lib/time";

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
