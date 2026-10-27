import { describe, expect, it } from "vitest";
import { zonedParts, zonedTime } from "@/lib/time";

describe("zonedTime", () => {
  it("converts a local time to an instant, honoring daylight saving time", () => {
    // New York is on EDT (UTC-4) until November 1, 2026, then EST (UTC-5).
    expect(zonedTime("America/New_York", 2026, 9, 28, 14).toISOString()).toBe(
      "2026-10-28T18:00:00.000Z",
    );
    expect(zonedTime("America/New_York", 2026, 11, 9, 14).toISOString()).toBe(
      "2026-12-09T19:00:00.000Z",
    );
  });

  it("handles the day daylight saving time starts", () => {
    // Clocks went forward at 2 a.m. on March 8, 2026 in New York.
    expect(zonedTime("America/New_York", 2026, 2, 8, 14).toISOString()).toBe(
      "2026-03-08T18:00:00.000Z",
    );
  });

  it("works for every bank's time zone", () => {
    expect(zonedTime("Europe/London", 2026, 10, 5, 12).toISOString()).toBe(
      "2026-11-05T12:00:00.000Z",
    );
    expect(zonedTime("Europe/London", 2026, 6, 30, 12).toISOString()).toBe(
      "2026-07-30T11:00:00.000Z",
    );
    expect(zonedTime("Europe/Berlin", 2026, 9, 29, 14, 15).toISOString()).toBe(
      "2026-10-29T13:15:00.000Z",
    );
    expect(zonedTime("Asia/Tokyo", 2026, 9, 30, 12).toISOString()).toBe(
      "2026-10-30T03:00:00.000Z",
    );
    // Sydney is on daylight saving time (UTC+11) in November.
    expect(zonedTime("Australia/Sydney", 2026, 10, 3, 14, 30).toISOString()).toBe(
      "2026-11-03T03:30:00.000Z",
    );
    expect(zonedTime("America/Toronto", 2026, 9, 28, 9, 45).toISOString()).toBe(
      "2026-10-28T13:45:00.000Z",
    );
  });
});

describe("zonedParts", () => {
  it("returns the wall-clock date and time in a time zone, with a 1-based month", () => {
    expect(zonedParts(Date.UTC(2026, 9, 28, 18), "America/New_York")).toMatchObject({
      year: 2026,
      month: 10,
      day: 28,
      hour: 14,
      minute: 0,
    });
  });

  it("uses 0 for midnight, not 24", () => {
    expect(zonedParts(Date.UTC(2026, 0, 1, 0), "UTC").hour).toBe(0);
  });
});
