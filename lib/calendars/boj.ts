import { cacheLife } from "next/cache";
import {
  calendarMeeting,
  calendarUnavailable,
  fetchCalendarPage,
  listed,
  monthIndex,
  type CalendarMeeting,
} from "@/lib/calendars";

// The current and next years are on the first page, earlier years on the second.
const CALENDAR_URLS = [
  "https://www.boj.or.jp/en/mopo/mpmsche_minu/index.htm",
  "https://www.boj.or.jp/en/mopo/mpmsche_minu/past.htm",
];

// Monetary Policy Meetings from the Bank of Japan's schedule: one table per year
// ("Table : 2026"), the first cell of each row giving the meeting days, e.g.
// "Jan. 22 (Thurs.), 23 (Fri.)" or "Apr. 30 (Wed.), May 1 (Thurs.)".
export async function getBojCalendar(): Promise<CalendarMeeting[]> {
  "use cache";
  try {
    const meetings = listed(await loadBojCalendar(), "Bank of Japan calendar");
    cacheLife("days");
    return meetings;
  } catch (error) {
    return calendarUnavailable(error);
  }
}

async function loadBojCalendar(): Promise<CalendarMeeting[]> {
  const pages = await Promise.all(
    CALENDAR_URLS.map(async (url, i) => {
      const res = await fetchCalendarPage(url);
      if (res.ok) return res.text();
      // Past meetings only label the track record; upcoming ones are required.
      if (i === 0) throw new Error(`Bank of Japan calendar responded ${res.status}`);
      return "";
    }),
  );

  const meetings: CalendarMeeting[] = [];
  for (const html of pages) {
    for (const [, yearText, table] of html.matchAll(
      /Table : (\d{4})<\/caption>([\s\S]*?)<\/table>/g,
    )) {
      const year = Number(yearText);
      for (const [, cell] of table.matchAll(/<tr>\s*<td>([\s\S]*?)<\/td>/g)) {
        const days = cell
          .replace(/<[^>]+>/g, "")
          .match(/([A-Z][a-z]+)\.? (\d{1,2}) \([^)]*\)(?:, (?:([A-Z][a-z]+)\.? )?(\d{1,2}) \()?/);
        if (!days) continue;
        const [, firstMonthText, first, lastMonthText, last] = days;
        const firstMonth = monthIndex(firstMonthText);
        const lastMonth = lastMonthText ? monthIndex(lastMonthText) : firstMonth;
        if (firstMonth < 0 || lastMonth < 0) continue;
        meetings.push(
          last
            ? calendarMeeting(year, lastMonth, Number(last), firstMonth, Number(first))
            : calendarMeeting(year, firstMonth, Number(first)),
        );
      }
    }
  }
  return meetings;
}
