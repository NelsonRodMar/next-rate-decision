import { describe, expect, it } from "vitest";
import { backtest, WEEK_BEFORE } from "@/lib/accuracy";
import { degenPosition } from "@/lib/degen";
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
