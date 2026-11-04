import { describe, expect, it } from "vitest";
import { describe as describeOutcome } from "@/lib/accuracy";
import { backtest, summarize, WEEK_BEFORE, type DecidedMeeting } from "@/lib/track-record";
import { decisionIsOut, degenPosition } from "@/lib/degen";
import type { Decision } from "@/lib/polymarket";

const decision = (daysLeft: number, price: number) =>
  ({
    announcementDate: new Date(Date.UTC(2026, 11, 1) + daysLeft * 86_400_000).toISOString(),
    updatedAt: new Date(Date.UTC(2026, 11, 1)).toISOString(),
    implied: { label: "Hold", price },
  }) as Decision;

describe("degenPosition", () => {
  it("pays the stake divided by the expected outcome's price", () => {
    const position = degenPosition(decision(10, 0.8));
    expect(position?.label).toBe("Hold");
    expect(position?.payout).toBeCloseTo(125);
    expect(position?.profit).toBeCloseTo(25);
  });

  it("has no position once the decision is out", () => {
    expect(degenPosition(decision(0, 0.8))).toBeNull();
    expect(degenPosition(decision(-2, 0.8))).toBeNull();
  });

  it("keeps the last price on a stale forecast", () => {
    const position = degenPosition({ ...decision(10, 0.8), stale: true });
    expect(position?.payout).toBeCloseTo(125);
  });

  it("has no position on a stale forecast once its decision is out", () => {
    const d = decision(10, 0.8);
    const after = new Date(new Date(d.announcementDate).getTime() + 1000).toISOString();
    expect(degenPosition({ ...d, stale: true, checkedAt: after })).toBeNull();
  });

  it("has no position when there's nothing left to win", () => {
    expect(degenPosition(decision(10, 1))).toBeNull();
    expect(degenPosition(decision(10, 0))).toBeNull();
  });
});

describe("backtest", () => {
  const meeting = (call: string | null, price: number | null, winnerTitle: string) => {
    const calls: (string | null)[] = [null, null, null];
    const prices: (number | null)[] = [null, null, null];
    calls[WEEK_BEFORE] = call;
    prices[WEEK_BEFORE] = price;
    return { calls, prices, winnerTitle };
  };

  it("adds up a fresh stake per meeting, wins and losses alike", () => {
    expect(
      backtest([
        meeting("No change", 0.8, "No change"), // pays $125
        meeting("No change", 0.5, "25 bps decrease"), // pays nothing
        meeting("25 bps increase", 0.25, "25 bps increase"), // pays $400
      ]),
    ).toMatchObject({ meetings: 3, wins: 2, staked: 300, returned: 525 });
  });

  it("leaves out meetings without a market a week before", () => {
    expect(backtest([meeting(null, null, "No change")])).toEqual({
      meetings: 0,
      wins: 0,
      staked: 0,
      returned: 0,
      compounded: 100,
    });
  });

  it("rolls one stake over from meeting to meeting", () => {
    const { compounded } = backtest([
      meeting("No change", 0.8, "No change"),
      meeting("25 bps increase", 0.5, "25 bps increase"),
    ]);
    expect(compounded).toBeCloseTo(250);
  });

  it("ends at nothing after one wrong call, even with wins after it", () => {
    const { compounded } = backtest([
      meeting("No change", 0.8, "25 bps decrease"),
      meeting("No change", 0.5, "No change"),
    ]);
    expect(compounded).toBe(0);
  });
});

describe("summarize", () => {
  const scored = (label: string, calls: (string | null)[], winnerTitle: string) =>
    ({
      meeting: { label, decidedAt: label },
      winnerTitle,
      calls,
      prices: calls.map(() => 0.5),
      forecast: calls.map((c) => (c ? { label: c, direction: "hold" } : null)),
    }) as DecidedMeeting;

  it("counts right calls per horizon, leaving out meetings without a market then", () => {
    const { horizons, misses, meetings } = summarize([
      scored("a", ["Hold", "Hold", "Hold"], "Hold"),
      scored("b", [null, "Cut", "Hold"], "Hold"),
    ]);
    expect(horizons.map((h) => [h.correct, h.total])).toEqual([
      [1, 1],
      [1, 2],
      [2, 2],
    ]);
    expect(misses).toMatchObject([{ decidedAt: "b", horizon: "1 week before", predicted: "Cut" }]);
    expect(meetings).toHaveLength(2);
  });
});

describe("market titles over time", () => {
  it("reads a hold however it was worded", () => {
    for (const title of ["No Change", "No change", "0 bps increase?", "0 bps increase after May meeting?"]) {
      expect(describeOutcome(title)).toEqual({ label: "Hold", direction: "hold" });
    }
  });

  it("reads sizes and directions", () => {
    expect(describeOutcome("25 bps increase after May meeting?")?.label).toBe("Hike 25 bps");
    expect(describeOutcome("25+ bps increase")?.label).toBe("Hike 25+ bps");
    expect(describeOutcome("50+ bps decrease")?.label).toBe("Cut 50+ bps");
  });
});

describe("decisionIsOut", () => {
  const decision = (announcementDate: string, more: Partial<Decision> = {}) =>
    ({ announcementDate, updatedAt: "2026-12-01T00:00:00.000Z", ...more }) as Decision;

  it("goes by when a live forecast was read", () => {
    expect(decisionIsOut(decision("2026-12-09T19:00:00.000Z"))).toBe(false);
    expect(decisionIsOut(decision("2026-11-30T19:00:00.000Z"))).toBe(true);
  });

  it("goes by when a stale forecast was served, not when it was saved", () => {
    const d = decision("2026-12-09T19:00:00.000Z", { stale: true });
    expect(decisionIsOut({ ...d, checkedAt: "2026-12-08T00:00:00.000Z" })).toBe(false);
    expect(decisionIsOut({ ...d, checkedAt: "2026-12-10T00:00:00.000Z" })).toBe(true);
  });
});
