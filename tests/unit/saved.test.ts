import { afterEach, describe, expect, it, vi } from "vitest";
import { getOdds, getSettledMeetings, meetingsToSave, scoreMeeting } from "@/lib/accuracy";
import { BANK_LIST, BANKS } from "@/lib/banks";
import { savedForecast, savedMeetings } from "@/lib/saved";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const down = () =>
  vi.stubGlobal("fetch", vi.fn(async () => new Response("", { status: 503 })));

describe("saved Polymarket data", () => {
  it.each(BANK_LIST.map((b) => b.id))("has %s's meetings and last forecast", (id) => {
    expect(savedMeetings(id).length).toBeGreaterThan(0);
    expect(savedForecast(id)?.bankId).toBe(id);
  });

  it("keeps meetings in order, without duplicates", () => {
    for (const { id } of BANK_LIST) {
      const dates = savedMeetings(id).map((m) => m.meeting.decidedAt);
      expect(dates).toEqual([...new Set(dates)].sort());
    }
  });

  it("serves past meetings without Polymarket", async () => {
    down();
    const settled = await getSettledMeetings("fed");
    expect(settled.length).toBe(savedMeetings("fed").length);
    expect(await getOdds(settled[0])).toEqual(savedMeetings("fed")[0].odds);
  });

  it("doesn't send the odds history along with the track record", async () => {
    down();
    const [first] = await getSettledMeetings("fed");
    expect(await scoreMeeting(first)).not.toHaveProperty("odds");
  });

  it("asks Polymarket only for what's listed now, not each old market", async () => {
    const urls: string[] = [];
    vi.stubGlobal("fetch", vi.fn(async (url: string) => {
      urls.push(url);
      return Response.json([]);
    }));
    await getSettledMeetings("fed");
    const polymarket = urls.filter((u) => u.includes("gamma-api"));
    expect(polymarket).toHaveLength(1);
    expect(polymarket[0]).toContain("tag_slug=fed-rates");
  });
});

describe("meetingsToSave", () => {
  const market = (groupItemTitle: string, yes: string) => ({
    groupItemTitle,
    outcomePrices: JSON.stringify([yes, "0"]),
    clobTokenIds: JSON.stringify([`token-${groupItemTitle}`, "no"]),
    closedTime: "2030-03-20 20:00:00+00",
  });
  const settled = {
    slug: "fed-decision-in-march-2030",
    title: "Fed decision in March?",
    description: "The FOMC meeting scheduled for March 19-20, 2030.",
    endDate: "2030-03-20T12:00:00Z",
    markets: [market("No change", "1"), market("25 bps decrease", "0")],
  };
  const decidedAt = "2030-03-20T18:00:00.000Z";
  const calendarMeeting = { label: "March 19-20, 2030", shortLabel: "Mar 19-20, 2030", decisionDay: "2030-03-20" };

  function polymarket({ prices = true } = {}) {
    vi.stubGlobal("fetch", vi.fn(async (url: string) => {
      if (url.includes("gamma-api")) return Response.json([settled]);
      if (!prices) return new Response("", { status: 503 });
      return Response.json({ data: [{ timestamp: 1, price: 0.8, resolution_seconds: 86_400 }] });
    }));
  }

  it("saves a complete meeting", async () => {
    polymarket();
    vi.spyOn(BANKS.fed, "calendar").mockResolvedValue([calendarMeeting]);
    const { meetings, failures } = await meetingsToSave("fed", new Set());
    expect(failures).toEqual([]);
    expect(meetings).toHaveLength(1);
    expect(meetings[0].meeting.meetingLongLabel).toBe("March 19-20, 2030");
    expect(meetings[0].odds.outcomes.length).toBeGreaterThan(0);
  });

  it.each([
    ["answers with nothing", () => vi.spyOn(BANKS.fed, "calendar").mockResolvedValue([])],
    ["fails", () => vi.spyOn(BANKS.fed, "calendar").mockRejectedValue(new Error("down"))],
  ])("doesn't save a meeting when the bank's calendar %s", async (_, calendar) => {
    polymarket();
    calendar();
    const { meetings, failures } = await meetingsToSave("fed", new Set());
    expect(meetings).toEqual([]);
    expect(failures).toEqual(["/fed/2030-03: the bank's calendar is unavailable"]);
  });

  it("doesn't save a meeting without its price history", async () => {
    polymarket({ prices: false });
    vi.spyOn(BANKS.fed, "calendar").mockResolvedValue([calendarMeeting]);
    const { meetings, failures } = await meetingsToSave("fed", new Set());
    expect(meetings).toEqual([]);
    expect(failures).toEqual(["/fed/2030-03: price history unavailable"]);
  });

  it("skips meetings already saved", async () => {
    polymarket();
    vi.spyOn(BANKS.fed, "calendar").mockResolvedValue([calendarMeeting]);
    const { meetings, failures } = await meetingsToSave("fed", new Set([decidedAt]));
    expect(meetings).toEqual([]);
    expect(failures).toEqual([]);
  });
});
