import { afterEach, describe, expect, it, vi } from "vitest";
import { BANKS } from "@/lib/banks";
import { calendarMeeting, findMeeting, monthIndex, officialCalendar } from "@/lib/calendars";
import { getBoeCalendar } from "@/lib/calendars/boe";
import { getEcbCalendar } from "@/lib/calendars/ecb";
import { getFedCalendar } from "@/lib/calendars/fed";
import { getRbaCalendar } from "@/lib/calendars/rba";

// The saved copy of the RBA's calendar, as data/polymarket.json would have it.
vi.mock("@/lib/saved", async (original) => ({
  ...(await original<typeof import("@/lib/saved")>()),
  savedCalendar: (bankId: string) =>
    bankId === "rba"
      ? [{ label: "December 7-8, 2026", shortLabel: "Dec 7-8, 2026", decisionDay: "2026-12-08" }]
      : [],
}));

// Answers fetch with the HTML of the first route whose key the URL contains.
function mockPages(routes: Record<string, string>) {
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string) => {
      const match = Object.keys(routes).find((key) => url.includes(key));
      return match
        ? new Response(routes[match])
        : new Response("Not found", { status: 404 });
    }),
  );
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("calendarMeeting", () => {
  it("labels a two-day meeting within a month", () => {
    expect(calendarMeeting(2026, 9, 28, 9, 27)).toEqual({
      label: "October 27-28, 2026",
      shortLabel: "Oct 27-28, 2026",
      decisionDay: "2026-10-28",
    });
  });

  it("labels a meeting spanning two months", () => {
    expect(calendarMeeting(2026, 4, 1, 3, 30)).toEqual({
      label: "April 30-May 1, 2026",
      shortLabel: "Apr 30-May 1, 2026",
      decisionDay: "2026-05-01",
    });
  });

  it("labels a one-day meeting", () => {
    expect(calendarMeeting(2026, 10, 5)).toEqual({
      label: "November 5, 2026",
      shortLabel: "Nov 5, 2026",
      decisionDay: "2026-11-05",
    });
  });
});

describe("monthIndex", () => {
  it("reads full, short and odd month names", () => {
    expect(monthIndex("September")).toBe(8);
    expect(monthIndex("Sept")).toBe(8);
    expect(monthIndex(" May ")).toBe(4);
  });

  it("returns -1 for anything else", () => {
    expect(monthIndex("Smarch")).toBe(-1);
  });
});

describe("findMeeting", () => {
  const calendar = [calendarMeeting(2026, 9, 28, 9, 27), calendarMeeting(2026, 11, 9, 11, 8)];

  it("finds the meeting on the decision day", () => {
    expect(findMeeting(calendar, "2026-10-28T18:00:00.000Z", "America/New_York")?.label).toBe(
      "October 27-28, 2026",
    );
  });

  it("uses the bank's time zone to tell the day", () => {
    // 11:30 p.m. on October 27 in New York, already October 28 in UTC: three days
    // after an October 24 meeting in New York, but four (too many) in UTC.
    const lateNight = "2026-10-28T03:30:00.000Z";
    const calendar = [calendarMeeting(2026, 9, 24)];
    expect(findMeeting(calendar, lateNight, "America/New_York")).not.toBeNull();
    expect(findMeeting(calendar, lateNight, "UTC")).toBeNull();
  });

  it("allows a few days' gap, but no more", () => {
    expect(findMeeting(calendar, "2026-10-31T18:00:00.000Z", "America/New_York")).not.toBeNull();
    expect(findMeeting(calendar, "2026-11-05T18:00:00.000Z", "America/New_York")).toBeNull();
    expect(findMeeting([], "2026-10-28T18:00:00.000Z", "America/New_York")).toBeNull();
  });
});

describe("getFedCalendar", () => {
  const row = (month: string, date: string) =>
    `<div class="fomc-meeting__month col-xs-5"><strong>${month}</strong></div>` +
    `<div class="fomc-meeting__date col-xs-4">${date}</div>`;

  it("reads meetings from the Fed's calendar page", async () => {
    mockPages({
      federalreserve: [
        "<h4>2026 FOMC Meetings</h4>",
        row("January", "27-28"),
        row("Apr/May", "30-1"),
        row("June", "16-17*"),
        row("August", "22 (notation vote)"),
        "<h4>2027 FOMC Meetings</h4>",
        row("January", "26-27"),
      ].join("\n"),
    });
    expect((await getFedCalendar()).map((m) => m.label)).toEqual([
      "January 27-28, 2026",
      "April 30-May 1, 2026",
      "June 16-17, 2026",
      "January 26-27, 2027",
    ]);
  });

  it("falls back to no dates, with a warning, when the page can't be loaded", async () => {
    mockPages({});
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    await expect(getFedCalendar()).resolves.toEqual([]);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("Fed calendar responded 404"));
  });

  it("says who is asking, since some banks block Node's default user agent", async () => {
    mockPages({ federalreserve: "" });
    vi.spyOn(console, "warn").mockImplementation(() => {});
    await getFedCalendar();
    const [, init] = vi.mocked(fetch).mock.calls[0] as [string, RequestInit];
    expect(new Headers(init.headers).get("User-Agent")).toBe(
      "Next Rate Decision (+https://www.nextratedecision.com)",
    );
  });
});

describe("getBoeCalendar", () => {
  it("reads confirmed and provisional dates", async () => {
    mockPages({
      bankofengland: [
        "<h2>2026 confirmed dates</h2>",
        "<table><tr><td>Thursday&nbsp;5 November</td></tr>",
        "<tr><td>Thursday 17 December</td></tr></table>",
        "<h2>2027 provisional dates</h2>",
        "<table><tr><td>Thursday&nbsp;4 February</td></tr></table>",
      ].join("\n"),
    });
    expect((await getBoeCalendar()).map((m) => m.label)).toEqual([
      "November 5, 2026",
      "December 17, 2026",
      "February 4, 2027",
    ]);
  });
});

describe("getEcbCalendar", () => {
  const entry = (date: string, text: string) => `<dt>${date}</dt><dd>${text}</dd>`;

  it("merges upcoming meetings with past ones from the accounts, skipping other meetings", async () => {
    mockPages({
      "/press/calendars/": [
        entry("28/10/2026", "Governing Council of the ECB: monetary policy meeting in Frankfurt (Day 1)"),
        entry("29/10/2026", "Governing Council of the ECB: monetary policy meeting in Frankfurt (Day 2), followed by press conference"),
        entry("05/11/2026", "Governing Council of the ECB: non-monetary policy meeting"),
        entry("26/11/2026", "General Council meeting"),
        entry("16/12/2026", "Governing Council of the ECB: monetary policy meeting (Day 1)"),
        entry("17/12/2026", "Governing Council of the ECB: monetary policy meeting (Day 2), followed by press conference"),
      ].join("\n"),
      "/press/accounts/": [
        "Meeting of 30 April-1 May 2025",
        "Meeting of 10-11 September 2025",
        "Meeting of 25 June 2025",
      ].join("<br>"),
    });
    const labels = (await getEcbCalendar()).map((m) => m.label);
    expect(labels).toEqual(
      expect.arrayContaining([
        "October 28-29, 2026",
        "December 16-17, 2026",
        "April 30-May 1, 2025",
        "September 10-11, 2025",
        "June 25, 2025",
      ]),
    );
    expect(labels).toHaveLength(5);
  });
});

describe("getRbaCalendar", () => {
  // As the page lists them since November 2026: "schedule", a caption with a class and
  // spaces, a row for months without meetings, and the Payments System Board after.
  const schedule = (year: number, ...cells: string[]) =>
    `<table class="table-linear"><caption class="no-wrap"> Board meeting schedule ${year} </caption>` +
    `<tbody><tr><th colspan="3">January</th></tr>` +
    cells.map((cell) => `<tr><th scope="row">Month</th>\n<td>${cell}</td><td>19 November</td></tr>`).join("") +
    "</tbody></table>";

  it("reads the Monetary Policy Board's meetings, across months too", async () => {
    mockPages({
      "rba.gov.au": [
        schedule(2026, "2&ndash;3 February", "31 March&ndash;1 April", "7&ndash;8 December"),
        schedule(2027, "1&ndash;2 February"),
      ].join("\n"),
    });
    expect((await getRbaCalendar()).map((m) => m.label)).toEqual([
      "February 2-3, 2026",
      "March 31-April 1, 2026",
      "December 7-8, 2026",
      "February 1-2, 2027",
    ]);
  });

  it("still reads the tables' earlier captions", async () => {
    mockPages({
      "rba.gov.au": `<table><caption>Board meeting schedules 2026</caption><tr><th scope="row">December</th><td>7&ndash;8 December</td></tr></table>`,
    });
    expect((await getRbaCalendar()).map((m) => m.label)).toEqual(["December 7-8, 2026"]);
  });

  it("counts a page without meetings as unavailable, such as one blocking the request", async () => {
    mockPages({ "rba.gov.au": "<html><body>Access denied</body></html>" });
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    await expect(getRbaCalendar()).resolves.toEqual([]);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("RBA calendar lists no meetings"));
  });
});

describe("officialCalendar", () => {
  it("reads the bank's own calendar first", async () => {
    const live = [calendarMeeting(2026, 11, 8, 11, 7)];
    expect(await officialCalendar({ ...BANKS.rba, calendar: async () => live })).toBe(live);
  });

  it("falls back to the saved copy while the bank's site can't be read", async () => {
    const blocked = { ...BANKS.rba, calendar: async () => [] };
    expect((await officialCalendar(blocked)).map((m) => m.label)).toEqual(["December 7-8, 2026"]);
    expect(await officialCalendar({ ...BANKS.boe, calendar: async () => [] })).toEqual([]);
  });
});
