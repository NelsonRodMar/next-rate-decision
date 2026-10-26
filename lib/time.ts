export const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

const formatters = new Map<string, Intl.DateTimeFormat>();

// Wall-clock date and time of an instant in a time zone (month is 1-based).
export function zonedParts(date: Date | number, timeZone: string) {
  let format = formatters.get(timeZone);
  if (!format) {
    format = new Intl.DateTimeFormat("en-US", {
      timeZone,
      hourCycle: "h23",
      year: "numeric",
      month: "numeric",
      day: "numeric",
      hour: "numeric",
      minute: "numeric",
    });
    formatters.set(timeZone, format);
  }
  return Object.fromEntries(
    format.formatToParts(date).map((p) => [p.type, Number(p.value)]),
  ) as Record<"year" | "month" | "day" | "hour" | "minute", number>;
}

// A wall-clock time in a time zone as an instant, honoring daylight saving time
// (month is 0-based, like Date.UTC).
export function zonedTime(
  timeZone: string,
  year: number,
  month: number,
  day: number,
  hour: number,
  minute = 0,
) {
  const guess = Date.UTC(year, month, day, hour, minute);
  const p = zonedParts(guess, timeZone);
  const wallClock = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute);
  return new Date(guess + (guess - wallClock));
}
