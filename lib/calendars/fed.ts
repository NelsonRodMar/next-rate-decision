import { cacheLife } from "next/cache";
import {
  calendarMeeting,
  calendarUnavailable,
  fetchCalendarPage,
  listed,
  monthIndex,
  type CalendarMeeting,
} from "@/lib/calendars";

const CALENDAR_URL = "https://www.federalreserve.gov/monetarypolicy/fomccalendars.htm";

// Scheduled FOMC meetings from the Fed's official calendar. Rows look like
// <strong>September</strong> … "15-16*" or <strong>Apr/May</strong> … "30-1";
// notation votes ("22 (notation vote)") are skipped.
export async function getFedCalendar(): Promise<CalendarMeeting[]> {
  "use cache";
  try {
    const meetings = listed(await loadFedCalendar(), "Fed calendar");
    cacheLife("days");
    return meetings;
  } catch (error) {
    return calendarUnavailable(error);
  }
}

async function loadFedCalendar(): Promise<CalendarMeeting[]> {
  const res = await fetchCalendarPage(CALENDAR_URL);
  if (!res.ok) throw new Error(`Fed calendar responded ${res.status}`);
  const html = await res.text();

  const meetings: CalendarMeeting[] = [];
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
      const [startMonth, endMonth = startMonth] = monthText.split("/").map(monthIndex);
      if (startMonth < 0 || endMonth < 0) continue;
      meetings.push(
        calendarMeeting(year, endMonth, Number(days[2]), startMonth, Number(days[1])),
      );
    }
  });
  return meetings;
}
