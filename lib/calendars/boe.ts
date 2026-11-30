import { cacheLife } from "next/cache";
import {
  calendarMeeting,
  calendarUnavailable,
  fetchCalendarPage,
  listed,
  monthIndex,
  type CalendarMeeting,
} from "@/lib/calendars";

const CALENDAR_URL = "https://www.bankofengland.co.uk/monetary-policy/upcoming-mpc-dates";

// MPC announcement dates from the Bank of England's calendar: a "2026 confirmed dates"
// (or "provisional dates") heading, then rows like <td>Thursday&nbsp;17 December</td>.
// The page only lists the current and coming years.
export async function getBoeCalendar(): Promise<CalendarMeeting[]> {
  "use cache";
  try {
    const meetings = listed(await loadBoeCalendar(), "Bank of England calendar");
    cacheLife("days");
    return meetings;
  } catch (error) {
    return calendarUnavailable(error);
  }
}

async function loadBoeCalendar(): Promise<CalendarMeeting[]> {
  const res = await fetchCalendarPage(CALENDAR_URL);
  if (!res.ok) throw new Error(`Bank of England calendar responded ${res.status}`);
  const html = await res.text();

  const meetings: CalendarMeeting[] = [];
  const years = [...html.matchAll(/(\d{4}) (?:confirmed|provisional) dates/g)];
  years.forEach((match, i) => {
    const year = Number(match[1]);
    const section = html.slice(match.index, years[i + 1]?.index);
    const rows = section.matchAll(
      /<td>\s*[A-Z][a-z]+day(?:\s|&nbsp;)+(\d{1,2})(?:\s|&nbsp;)+([A-Z][a-z]+)/g,
    );
    for (const [, day, monthText] of rows) {
      const month = monthIndex(monthText);
      if (month >= 0) meetings.push(calendarMeeting(year, month, Number(day)));
    }
  });
  return meetings;
}
