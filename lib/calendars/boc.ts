import { cacheLife } from "next/cache";
import {
  calendarMeeting,
  calendarUnavailable,
  fetchCalendarPage,
  listed,
  monthIndex,
  type CalendarMeeting,
} from "@/lib/calendars";

const CALENDAR_URL = "https://www.bankofcanada.ca/core-functions/monetary-policy/key-interest-rate/";

// Interest rate announcement dates from the Bank of Canada. One page holds the
// "Schedule for 2026" (and 2027) tables, rows like <td>January&nbsp;27</td>, and a
// table of recent announcements, rows like <th data-date="2025-10-29">. Announcements
// are single days.
export async function getBocCalendar(): Promise<CalendarMeeting[]> {
  "use cache";
  try {
    const meetings = listed(await loadBocCalendar(), "Bank of Canada calendar");
    cacheLife("days");
    return meetings;
  } catch (error) {
    return calendarUnavailable(error);
  }
}

async function loadBocCalendar(): Promise<CalendarMeeting[]> {
  const res = await fetchCalendarPage(CALENDAR_URL);
  if (!res.ok) throw new Error(`Bank of Canada calendar responded ${res.status}`);
  const html = await res.text();

  const byDay = new Map<string, CalendarMeeting>();
  const add = (m: CalendarMeeting) => byDay.set(m.decisionDay, m);

  for (const [, yearText, table] of html.matchAll(
    /Schedule for (\d{4})\s*<\/caption>([\s\S]*?)<\/table>/g,
  )) {
    for (const [, monthText, day] of table.matchAll(
      /<tr>\s*<td>\s*([A-Z][a-z]+)(?:\s|&nbsp;)+(\d{1,2})\s*<\/td>/g,
    )) {
      const month = monthIndex(monthText);
      if (month >= 0) add(calendarMeeting(Number(yearText), month, Number(day)));
    }
  }
  for (const [, year, month, day] of html.matchAll(/data-date="(\d{4})-(\d{2})-(\d{2})"/g)) {
    add(calendarMeeting(Number(year), Number(month) - 1, Number(day)));
  }
  return [...byDay.values()];
}
