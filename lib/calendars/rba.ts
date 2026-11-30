import { cacheLife } from "next/cache";
import {
  calendarMeeting,
  calendarUnavailable,
  fetchCalendarPage,
  listed,
  monthIndex,
  type CalendarMeeting,
} from "@/lib/calendars";

const CALENDAR_URL = "https://www.rba.gov.au/schedules-events/board-meeting-schedules.html";

// Monetary Policy Board meetings from the RBA's schedule: one table per year
// ("Board meeting schedule 2026", "schedules" until November 2026), the Monetary Policy
// Board in the first cell of each month's row, e.g. "2&ndash;3 February" or
// "31 March&ndash;1 April". The page lists the current and next years.
export async function getRbaCalendar(): Promise<CalendarMeeting[]> {
  "use cache";
  try {
    const meetings = listed(await loadRbaCalendar(), "RBA calendar");
    cacheLife("days");
    return meetings;
  } catch (error) {
    return calendarUnavailable(error);
  }
}

async function loadRbaCalendar(): Promise<CalendarMeeting[]> {
  const res = await fetchCalendarPage(CALENDAR_URL);
  if (!res.ok) throw new Error(`RBA calendar responded ${res.status}`);
  const html = await res.text();

  const meetings: CalendarMeeting[] = [];
  for (const [, yearText, table] of html.matchAll(
    /Board meeting schedules? (\d{4})\s*<\/caption>([\s\S]*?)<\/table>/g,
  )) {
    const year = Number(yearText);
    for (const [, cell] of table.matchAll(/<th scope="row">[^<]*<\/th>\s*<td>([^<]*)<\/td>/g)) {
      const days = cell
        .replace(/&ndash;|–/g, "-")
        .trim()
        .match(/^(\d{1,2})(?: ([A-Z][a-z]+))?(?:-(\d{1,2}))? ([A-Z][a-z]+)$/);
      if (!days) continue;
      const [, first, firstMonthText, last, lastMonthText] = days;
      const lastMonth = monthIndex(lastMonthText);
      const firstMonth = firstMonthText ? monthIndex(firstMonthText) : lastMonth;
      if (firstMonth < 0 || lastMonth < 0) continue;
      meetings.push(
        last
          ? calendarMeeting(year, lastMonth, Number(last), firstMonth, Number(first))
          : calendarMeeting(year, lastMonth, Number(first)),
      );
    }
  }
  return meetings;
}
