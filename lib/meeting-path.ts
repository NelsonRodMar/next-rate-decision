import type { Bank } from "@/lib/banks";
import { SITE_URL } from "@/lib/site";
import { MONTHS, zonedParts } from "@/lib/time";

// Every meeting has its own page, /<bank>/<YYYY-MM> (e.g. /fed/2026-10), named after
// the month of the decision in the bank's time zone. Shared links point there, so a
// post keeps a preview that matches it once the bank has moved on to its next meeting.
export const meetingKey = (bank: Bank, iso: string) => {
  const { year, month } = zonedParts(new Date(iso), bank.timeZone);
  return `${year}-${String(month).padStart(2, "0")}`;
};

export const isMeetingKey = (key: string) => /^\d{4}-(0[1-9]|1[0-2])$/.test(key);

export const meetingPath = (bank: Bank, key: string) => `/${bank.id}/${key}`;
export const meetingUrl = (bank: Bank, key: string) => `${SITE_URL}${meetingPath(bank, key)}`;

// "October 2026", for a meeting whose dates aren't known yet.
export const monthLabel = (key: string) => {
  const [year, month] = key.split("-").map(Number);
  return `${MONTHS[month - 1]} ${year}`;
};
