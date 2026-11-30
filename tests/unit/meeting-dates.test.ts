import { describe, expect, it } from "vitest";
import { BANKS } from "@/lib/banks";
import { calendarMeeting } from "@/lib/calendars";
import { calendarPage, lastDecision, meetingDates, tally } from "@/lib/meeting-dates";
import type { Direction } from "@/lib/polymarket";
import type { Meeting } from "@/lib/track-record";

const rba = BANKS.rba; // decisions at 2:30 p.m. Sydney time

// A settled RBA meeting, decided at 2:30 p.m. Sydney time (03:30 UTC in summer).
const decided = (day: string, longLabel: string, label: string, direction: Direction): Meeting => ({
  decidedAt: `${day}T03:30:00.000Z`,
  meetingLabel: longLabel,
  meetingLongLabel: longLabel,
  label,
  direction,
  url: "https://polymarket.com/event/rba",
  path: `/rba/${day.slice(0, 7)}`,
});

const calendar = [
  calendarMeeting(2025, 11, 9, 11, 8), // December 8-9, 2025: last year, left out
  calendarMeeting(2026, 1, 3, 1, 2), // February 2-3, 2026
  calendarMeeting(2026, 10, 3, 10, 2), // November 2-3, 2026
  calendarMeeting(2026, 11, 8, 11, 7), // December 7-8, 2026
  calendarMeeting(2027, 1, 2, 1, 1), // February 1-2, 2027
];
const november = decided("2026-11-03", "November 2-3, 2026", "Hike 25 bps", "hike");
const december = "2026-12-08T03:30:00.000Z";
const now = new Date("2026-11-30T10:00:00.000Z");

describe("meetingDates", () => {
  it("lists the meetings still to come this year and next, the next one marked", () => {
    expect(meetingDates(rba, calendar, december, now)).toEqual([
      {
        year: 2026,
        meetings: [
          { label: "December 7-8, 2026", month: "Dec", days: "7–8", decisionDay: "2026-12-08", next: true },
        ],
      },
      {
        year: 2027,
        meetings: [
          { label: "February 1-2, 2027", month: "Feb", days: "1–2", decisionDay: "2027-02-02", next: false },
        ],
      },
    ]);
  });

  it("keeps a meeting until its decision is announced", () => {
    // 2:00 p.m. in Sydney on December 8: half an hour before the decision.
    const justBefore = new Date("2026-12-08T03:00:00.000Z");
    expect(meetingDates(rba, calendar, december, justBefore)[0].meetings[0].label).toBe(
      "December 7-8, 2026",
    );
    const justAfter = new Date("2026-12-08T04:00:00.000Z");
    expect(meetingDates(rba, calendar, null, justAfter).map((y) => y.year)).toEqual([2027]);
  });

  it("marks no meeting as next when there's no forecast to show", () => {
    const years = meetingDates(rba, calendar, null, now);
    expect(years.flatMap((y) => y.meetings).some((m) => m.next)).toBe(false);
  });

  it("is empty without the bank's calendar", () => {
    expect(meetingDates(rba, [], december, now)).toEqual([]);
  });
});

describe("calendarPage", () => {
  it("splits a meeting's dates into a month and days, as a calendar page shows them", () => {
    expect(calendarPage("Dec 7-8, 2026")).toEqual({ month: "Dec", days: "7–8" });
    expect(calendarPage("Jul 31-Aug 1, 2028")).toEqual({ month: "Jul–Aug", days: "31–1" });
    expect(calendarPage("Dec 17, 2026")).toEqual({ month: "Dec", days: "17" });
    // Anything else is shown as it is.
    expect(calendarPage("Sometime in 2027")).toEqual({ month: "", days: "Sometime in 2027" });
  });
});

describe("tally", () => {
  const of = (...directions: Direction[]) => directions.map((direction) => ({ direction }));

  it("counts decisions, most frequent first", () => {
    expect(tally(of("hike", "hike", "hold", "hike", "hold", "hike", "hike"))).toBe("5 hikes and 2 holds");
    expect(tally(of("hold", "cut", "hold", "hike", "hold"))).toBe("3 holds, 1 hike and 1 cut");
    expect(tally(of("hold"))).toBe("1 hold");
  });
});

describe("lastDecision", () => {
  const year = [
    decided("2026-02-03", "February 2-3, 2026", "Hike", "hike"),
    decided("2026-06-16", "June 15-16, 2026", "Hold", "hold"),
    november,
  ];

  it("gives the latest decision and how its year went so far", () => {
    expect(lastDecision(rba, calendar, year, now)).toEqual({
      meeting: november,
      year: 2026,
      yearOver: false,
      tally: "2 hikes and 1 hold",
    });
  });

  it("says when the year is over, and gives no tally for a single decision", () => {
    const december = decided("2026-12-08", "December 7-8, 2026", "Hold", "hold");
    const january = new Date("2027-01-15T00:00:00.000Z");
    expect(lastDecision(rba, calendar, [...year, december], january)).toMatchObject({
      meeting: december,
      year: 2026,
      yearOver: true,
      tally: "2 hikes and 2 holds",
    });
    expect(lastDecision(rba, calendar, [november], now)?.tally).toBeNull();
  });

  it("gives nothing while a later decision is out but not settled", () => {
    const afterDecember = new Date("2026-12-08T05:00:00.000Z");
    expect(lastDecision(rba, calendar, year, afterDecember)).toBeNull();
    // Just before it, November is still the last decision.
    const beforeDecember = new Date("2026-12-08T03:00:00.000Z");
    expect(lastDecision(rba, calendar, year, beforeDecember)?.meeting).toBe(november);
    expect(lastDecision(rba, calendar, [], now)).toBeNull();
  });
});
