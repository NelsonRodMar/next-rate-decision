import { cacheLife } from "next/cache";
import {
  calendarMeeting,
  calendarUnavailable,
  fetchCalendarPage,
  listed,
  monthIndex,
  type CalendarMeeting,
} from "@/lib/calendars";

const CALENDAR_URL = "https://www.ecb.europa.eu/press/calendars/mgcgc/html/index.en.html";
const ACCOUNTS_URL = (year: number) =>
  `https://www.ecb.europa.eu/press/accounts/${year}/html/index_include.en.html`;

// The ECB's calendar only lists upcoming meetings; past ones come from the accounts it
// publishes about four weeks after each meeting ("Meeting of 29-30 October 2025").
export async function getEcbCalendar(): Promise<CalendarMeeting[]> {
  "use cache";
  try {
    const meetings = listed(await loadEcbCalendar(), "ECB calendar");
    cacheLife("days");
    return meetings;
  } catch (error) {
    return calendarUnavailable(error);
  }
}

async function loadEcbCalendar(): Promise<CalendarMeeting[]> {
  const year = new Date().getFullYear();
  const lists = await Promise.all([
    // Upcoming meetings are the ones pages need; the accounts only add past ones.
    getUpcomingMeetings().then((meetings) => listed(meetings, "ECB calendar")),
    // Two years back covers the 15 meetings of the track record.
    ...[year, year - 1, year - 2].map((y) => getAccountMeetings(y).catch(() => [])),
  ]);
  const byDay = new Map(lists.flat().map((m) => [m.decisionDay, m]));
  return [...byDay.values()];
}

// "Meeting of 29-30 October 2025", "Meeting of 30 April-1 May 2025", "Meeting of 25 June 2025".
async function getAccountMeetings(year: number): Promise<CalendarMeeting[]> {
  const res = await fetchCalendarPage(ACCOUNTS_URL(year));
  if (!res.ok) throw new Error(`ECB accounts responded ${res.status}`);
  const html = await res.text();
  const meetings: CalendarMeeting[] = [];
  for (const [, first, firstMonth, last, lastMonth, y] of html.matchAll(
    /Meeting of (\d{1,2})(?: ([A-Z][a-z]+))?(?:-(\d{1,2}))? ([A-Z][a-z]+) (\d{4})/g,
  )) {
    const endMonth = monthIndex(lastMonth);
    if (endMonth < 0) continue;
    meetings.push(
      last
        ? calendarMeeting(
            Number(y),
            endMonth,
            Number(last),
            firstMonth ? monthIndex(firstMonth) : endMonth,
            Number(first),
          )
        : calendarMeeting(Number(y), endMonth, Number(first)),
    );
  }
  return meetings;
}

// Governing Council monetary policy meetings from the ECB's calendar. Each meeting is
// two rows, "<dt>28/10/2026</dt><dd>…monetary policy meeting in Frankfurt (Day 1)</dd>"
// then "(Day 2), followed by press conference"; non-monetary and General Council
// meetings are skipped.
async function getUpcomingMeetings(): Promise<CalendarMeeting[]> {
  const res = await fetchCalendarPage(CALENDAR_URL);
  if (!res.ok) throw new Error(`ECB calendar responded ${res.status}`);
  const html = await res.text();

  const meetings: CalendarMeeting[] = [];
  let firstDay: [number, number, number] | null = null; // [year, month, day] of Day 1
  const single = ([year, month, day]: [number, number, number]) =>
    meetings.push(calendarMeeting(year, month, day));

  for (const [, day, month, year, text] of html.matchAll(
    /<dt>\s*(\d{2})\/(\d{2})\/(\d{4})\s*<\/dt>\s*<dd>([\s\S]*?)<\/dd>/g,
  )) {
    if (!/monetary policy meeting/i.test(text) || /non-monetary/i.test(text)) continue;
    const date: [number, number, number] = [Number(year), Number(month) - 1, Number(day)];
    if (/Day 2/i.test(text)) {
      if (firstDay) {
        meetings.push(calendarMeeting(date[0], date[1], date[2], firstDay[1], firstDay[2]));
      } else {
        single(date);
      }
      firstDay = null;
    } else {
      if (firstDay) single(firstDay); // a one-day meeting
      firstDay = date;
    }
  }
  if (firstDay) single(firstDay);
  return meetings;
}
