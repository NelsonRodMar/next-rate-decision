import { subject, type Bank } from "@/lib/banks";
import type { Decision } from "@/lib/polymarket";
import { SITE_NAME, SITE_URL } from "@/lib/site";

const DURATION_MS = 30 * 60_000;
const ALARM_MINUTES = 15;

export type ReminderLinks = { google: string; outlook: string; ics: string };

// "2026-10-28T18:00:00.000Z" → "20261028T180000Z", the compact form calendars expect.
const compact = (iso: string) => iso.replace(/[-:]/g, "").replace(/\.\d{3}/, "");

// Commas, semicolons and backslashes are special in .ics text; newlines become \n.
const icsText = (s: string) => s.replace(/[\\;,]/g, (c) => `\\${c}`).replace(/\n/g, "\\n");

// Add-to-calendar links for the upcoming decision: Google and Outlook open a prefilled
// event, the .ics file (a data URL) suits Apple Calendar and everything else.
export function reminderLinks(bank: Bank, d: Decision): ReminderLinks {
  const start = new Date(d.announcementDate).toISOString();
  const end = new Date(Date.parse(start) + DURATION_MS).toISOString();
  const page = `${SITE_URL}${bank.path}`;
  // "Fed rate decision (FOMC)", but just "BoJ rate decision" when the names match.
  const title = `${bank.shortName} rate decision${bank.committee === bank.shortName ? "" : ` (${bank.committee})`}`;
  const details = [
    `${bank.name} interest rate decision, ${bank.committee} meeting ${d.meetingLabel}.`,
    bank.announcement.approximate
      ? `${subject(bank)} sets no fixed time: the decision comes when the meeting ends.`
      : null,
    `Live odds and countdown: ${page}`,
  ]
    .filter(Boolean)
    .join("\n\n");

  const google = new URL("https://calendar.google.com/calendar/render");
  google.search = new URLSearchParams({
    action: "TEMPLATE",
    text: title,
    dates: `${compact(start)}/${compact(end)}`,
    details,
    location: page,
  }).toString();

  const outlook = new URL("https://outlook.live.com/calendar/0/action/compose");
  outlook.search = new URLSearchParams({
    path: "/calendar/action/compose",
    rru: "addevent",
    subject: title,
    startdt: start,
    enddt: end,
    body: details,
    location: page,
  }).toString();

  const ics = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    `PRODID:-//${SITE_NAME}//Reminder//EN`,
    "BEGIN:VEVENT",
    `UID:${bank.id}-${compact(start)}@${new URL(SITE_URL).host}`,
    `DTSTAMP:${compact(new Date(d.updatedAt).toISOString())}`,
    `DTSTART:${compact(start)}`,
    `DTEND:${compact(end)}`,
    `SUMMARY:${icsText(title)}`,
    `DESCRIPTION:${icsText(details)}`,
    `LOCATION:${icsText(page)}`,
    `URL:${page}`,
    "BEGIN:VALARM",
    "ACTION:DISPLAY",
    `DESCRIPTION:${icsText(title)}`,
    `TRIGGER:-PT${ALARM_MINUTES}M`,
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");

  return {
    google: google.toString(),
    outlook: outlook.toString(),
    ics: `data:text/calendar;charset=utf-8,${encodeURIComponent(ics)}`,
  };
}
