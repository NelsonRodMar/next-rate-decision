import { afterEach, describe, expect, it, vi } from "vitest";
import { BANKS } from "@/lib/banks";
import {
  decisionMoment,
  fetchNextDecision,
  getNextDecision,
  meetingFromDescription,
  polymarketEventUrl,
} from "@/lib/polymarket";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("decisionMoment", () => {
  it("is the bank's announcement time on the decision day", () => {
    expect(decisionMoment(BANKS.fed, 2026, 9, 28)).toBe("2026-10-28T18:00:00.000Z");
    expect(decisionMoment(BANKS.ecb, 2026, 9, 29)).toBe("2026-10-29T13:15:00.000Z");
    expect(decisionMoment(BANKS.boc, 2026, 9, 28)).toBe("2026-10-28T13:45:00.000Z");
  });
});

describe("meetingFromDescription", () => {
  it("reads a two-day meeting (Fed, ECB)", () => {
    const m = meetingFromDescription(
      BANKS.fed,
      "The FOMC meeting scheduled for October 27-28, 2026 will decide on rates.",
    );
    expect(m).toEqual({
      announcementDate: "2026-10-28T18:00:00.000Z",
      meeting: {
        label: "October 27-28, 2026",
        shortLabel: "Oct 27-28, 2026",
        decisionDay: "2026-10-28",
      },
    });
  });

  it("reads a one-day meeting (BoE)", () => {
    const m = meetingFromDescription(BANKS.boe, "The MPC meeting scheduled for November 5, 2026.");
    expect(m?.announcementDate).toBe("2026-11-05T12:00:00.000Z");
    expect(m?.meeting.label).toBe("November 5, 2026");
  });

  it("reads a release date (BoJ)", () => {
    const m = meetingFromDescription(
      BANKS.boj,
      "The statement is scheduled to be released on October 30, 2026.",
    );
    expect(m?.announcementDate).toBe("2026-10-30T03:00:00.000Z");
  });

  it("returns null without a date it understands", () => {
    expect(meetingFromDescription(BANKS.fed, "No date here.")).toBeNull();
    expect(meetingFromDescription(BANKS.fed, "scheduled for Smarch 5, 2026")).toBeNull();
  });
});

describe("polymarketEventUrl", () => {
  it("links to the event with the referral code", () => {
    expect(polymarketEventUrl("fed-decision-in-october")).toBe(
      "https://polymarket.com/event/fed-decision-in-october?via=nextratedecision",
    );
  });
});

describe("getNextDecision", () => {
  const market = (groupItemTitle: string, yes: number, closed = false) => ({
    groupItemTitle,
    closed,
    outcomePrices: JSON.stringify([String(yes), String(1 - yes)]),
  });

  const event = (slug: string, markets: ReturnType<typeof market>[]) => ({
    slug,
    title: "Fed decision in October?",
    description: "The FOMC meeting scheduled for October 27-28, 2026.",
    endDate: "2026-10-29T03:59:00Z",
    markets,
  });

  // Polymarket answers with these events; the Fed's calendar is unreachable.
  function mockPolymarket(events: ReturnType<typeof event>[]) {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string) =>
        url.startsWith("https://gamma-api.polymarket.com/events")
          ? Response.json(events)
          : new Response("Unavailable", { status: 503 }),
      ),
    );
  }

  it("picks the most likely outcome of the first meeting with open markets", async () => {
    mockPolymarket([
      event("fed-decision-in-september", [market("No change", 1, true)]),
      event("fed-decision-in-october", [
        market("25 bps decrease", 0.3),
        market("No change", 0.6),
        market("25 bps increase", 0.1),
        market("Some other question", 0.99),
      ]),
    ]);
    const d = await getNextDecision("fed");
    expect(d).toMatchObject({
      bankId: "fed",
      meetingLabel: "October 27-28, 2026",
      meetingShortLabel: "Oct 27-28, 2026",
      announcementDate: "2026-10-28T18:00:00.000Z",
      implied: { label: "Hold", direction: "hold" },
      url: "https://polymarket.com/event/fed-decision-in-october?via=nextratedecision",
    });
    expect(d.implied.probability).toBeCloseTo(0.6);
    expect(d.implied.price).toBe(0.6);
  });

  it("scales probabilities when prices don't add up to 100%", async () => {
    mockPolymarket([
      event("fed-decision-in-october", [market("25 bps decrease", 0.9), market("No change", 0.2)]),
    ]);
    const d = await getNextDecision("fed");
    expect(d.implied.label).toBe("Cut 25 bps");
    expect(d.implied.probability).toBeCloseTo(0.9 / 1.1);
    expect(d.implied.price).toBe(0.9);
  });

  it("fails when no meeting has open markets", async () => {
    mockPolymarket([event("fed-decision-in-september", [market("No change", 1, true)])]);
    await expect(fetchNextDecision("fed")).rejects.toThrow("No open FOMC market");
  });

  it("says when Polymarket is down", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("", { status: 500 })));
    await expect(fetchNextDecision("fed")).rejects.toThrow("Polymarket API responded 500");
  });

  it("falls back to the last forecast when Polymarket is down, and says so", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("", { status: 500 })));
    const d = await getNextDecision("fed");
    expect(d.stale).toBe(true);
    expect(d.bankId).toBe("fed");
    expect(d.implied.label).toMatch(/^(Hold|Cut|Hike)/);
  });

  it("falls back the same way when the request itself fails", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => {
      throw new TypeError("fetch failed");
    }));
    expect((await getNextDecision("ecb")).stale).toBe(true);
  });

  it("isn't marked stale when Polymarket answers", async () => {
    mockPolymarket([event("fed-decision-in-october", [market("No change", 0.6)])]);
    expect((await getNextDecision("fed")).stale).toBeUndefined();
  });
});
