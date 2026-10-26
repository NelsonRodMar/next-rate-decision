import { cacheLife } from "next/cache";

const CALENDAR_URL = "https://www.federalreserve.gov/monetarypolicy/fomccalendars.htm";

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

export type FomcMeeting = {
  label: string; // as the Fed lists it, e.g. "September 15-16, 2026" or "April 30-May 1, 2024"
  shortLabel: string; // "Sep 15-16, 2026"
  decisionDay: string; // YYYY-MM-DD, the meeting's last day
};

const isoDay = (year: number, month: number, day: number) =>
  `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;

// Scheduled meetings from the Fed's official calendar. Rows look like
// <strong>September</strong> … "15-16*" or <strong>Apr/May</strong> … "30-1";
// notation votes ("22 (notation vote)") are skipped.
export async function getFomcCalendar(): Promise<FomcMeeting[]> {
  "use cache";
  cacheLife("days");

  const res = await fetch(CALENDAR_URL);
  if (!res.ok) throw new Error(`Fed calendar responded ${res.status}`);
  const html = await res.text();

  const meetings: FomcMeeting[] = [];
  const years = [...html.matchAll(/(\d{4}) FOMC Meetings/g)];
  years.forEach((match, i) => {
    const year = Number(match[1]);
    const section = html.slice(match.index, years[i + 1]?.index);
    const rows = section.matchAll(
      /fomc-meeting__month[^>]*><strong>([^<]+)<\/strong>[\s\S]*?fomc-meeting__date[^>]*>([^<]*)</g,
    );
    for (const [, monthText, dateText] of rows) {
      const days = dateText.trim().match(/^(\d{1,2})-(\d{1,2})\*?$/);
      if (!days) continue;
      const [, first, last] = days;
      const [startMonth, endMonth = startMonth] = monthText
        .split("/")
        .map((name) => MONTHS.findIndex((m) => m.startsWith(name.trim().slice(0, 3))));
      if (startMonth < 0 || endMonth < 0) continue;
      const format = (name: (month: number) => string) =>
        startMonth === endMonth
          ? `${name(startMonth)} ${first}-${last}, ${year}`
          : `${name(startMonth)} ${first}-${name(endMonth)} ${last}, ${year}`;
      meetings.push({
        label: format((m) => MONTHS[m]),
        shortLabel: format((m) => MONTHS[m].slice(0, 3)),
        decisionDay: isoDay(year, endMonth, Number(last)),
      });
    }
  });
  return meetings;
}

// The calendar meeting whose decision falls on (or within a few days of) this moment.
export function findMeeting(calendar: FomcMeeting[], decidedAt: string) {
  const day = new Date(decidedAt).toLocaleDateString("en-CA", {
    timeZone: "America/New_York",
  }); // YYYY-MM-DD
  const daysApart = (m: FomcMeeting) =>
    Math.abs(Date.parse(m.decisionDay) - Date.parse(day)) / 86_400_000;
  const closest = calendar.reduce<FomcMeeting | null>(
    (best, m) => (!best || daysApart(m) < daysApart(best) ? m : best),
    null,
  );
  return closest && daysApart(closest) <= 3 ? closest : null;
}
