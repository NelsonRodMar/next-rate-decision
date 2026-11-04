import { describe, expect, it } from "vitest";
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
    expect(position?.days).toBe(10);
    expect(position?.payout).toBeCloseTo(125);
    expect(position?.profit).toBeCloseTo(25);
  });

  it("annualizes the profit without compounding", () => {
    // 25% in 73 days, five times over a year.
    expect(degenPosition(decision(73, 0.8))?.apr).toBeCloseTo(1.25);
  });

  it("leaves out the APR in the last day", () => {
    expect(degenPosition(decision(0.5, 0.8))?.apr).toBeNull();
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
