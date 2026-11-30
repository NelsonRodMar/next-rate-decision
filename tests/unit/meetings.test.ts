import { describe, expect, it } from "vitest";
import { BANKS } from "@/lib/banks";
import { isMeetingKey, meetingKey, meetingPath, meetingUrl, monthLabel } from "@/lib/meeting-path";
import { oddsStory, resultSummary } from "@/lib/meetings";
import { chance } from "@/lib/odds";

describe("meeting addresses", () => {
  it("names a meeting after the month of its decision in the bank's time zone", () => {
    expect(meetingKey(BANKS.fed, "2026-10-28T18:00:00.000Z")).toBe("2026-10");
    // Noon in Tokyo on December 1 is still November 30 in UTC.
    expect(meetingKey(BANKS.boj, "2026-12-01T03:00:00.000Z")).toBe("2026-12");
    expect(meetingPath(BANKS.ecb, "2026-10")).toBe("/ecb/2026-10");
    // The Fed's live page is the home page, but its meetings follow the same pattern.
    expect(meetingUrl(BANKS.fed, "2026-10")).toBe("https://www.nextratedecision.com/fed/2026-10");
  });

  it("only accepts a year and a month", () => {
    expect(isMeetingKey("2026-10")).toBe(true);
    for (const key of ["2026-13", "2026-00", "2026-1", "october", "2026-10-28"]) {
      expect(isMeetingKey(key)).toBe(false);
    }
  });

  it("reads a key as a month", () => {
    expect(monthLabel("2026-10")).toBe("October 2026");
  });
});

describe("resultSummary", () => {
  it("completes a sentence about the decision", () => {
    expect(resultSummary({ label: "Hold", direction: "hold" })).toBe("held interest rates steady");
    expect(resultSummary({ label: "Cut 25 bps", direction: "cut" })).toBe(
      "cut interest rates by 25 basis points",
    );
    expect(resultSummary({ label: "Hike 50+ bps", direction: "hike" })).toBe(
      "raised interest rates by 50 basis points or more",
    );
    // Direction-only markets (the RBA's early 2026 ones).
    expect(resultSummary({ label: "Cut", direction: "cut" })).toBe("cut interest rates");
  });
});

describe("oddsStory", () => {
  const day = (iso: string) => Date.parse(`${iso}T12:00:00Z`) / 1000;
  const decidedAt = "2026-09-16T18:00:00.000Z";
  const outcomes = (dayBefore: Record<string, number>, won: string) =>
    Object.entries(dayBefore).map(([label, p]) => ({ label, won: label === won, odds: [null, null, p] }));

  it("starts a month before and tells when the day before's favorite took the lead", () => {
    const story = oddsStory(
      BANKS.fed,
      {
        outcomes: outcomes({ "Hike 25 bps": 0.81, Hold: 0.18 }, "Hike 25 bps"),
        leaders: [
          { t: day("2026-06-18"), label: "Hike 25 bps", p: 0.5 }, // a new market's noise
          { t: day("2026-08-16"), label: "Hold", p: 0.75 },
          { t: day("2026-09-04"), label: "Hike 25 bps", p: 0.55 },
          { t: day("2026-09-15"), label: "Hike 25 bps", p: 0.81 },
        ],
      },
      decidedAt,
    );
    expect(story).toEqual([
      "A month before the decision, Hold was the favorite at 75%.",
      "Hike 25 bps took the lead on September 4, 2026, 12 days before the decision, and was at 81% the day before.",
    ]);
  });

  it("says when the favorite never changed, and gives the result's odds after a miss", () => {
    const story = oddsStory(
      BANKS.ecb,
      {
        outcomes: outcomes({ Hold: 0.7, "Cut 25 bps": 0.3 }, "Cut 25 bps"),
        leaders: [
          { t: day("2026-09-01"), label: "Hold", p: 0.9 },
          { t: day("2026-09-15"), label: "Hold", p: 0.7 },
        ],
      },
      decidedAt,
    );
    expect(story).toEqual([
      "When the market opened on September 1, 2026, Hold was the favorite at 90%.",
      "It stayed the favorite, and was at 70% the day before.",
      "The result, Cut 25 bps, was at 30% the day before.",
    ]);
  });

  it("says when the favorite lost the lead and took it back", () => {
    const story = oddsStory(
      BANKS.boe,
      {
        outcomes: outcomes({ Hold: 0.6 }, "Hold"),
        leaders: [
          { t: day("2026-08-01"), label: "Hold", p: 0.6 },
          { t: day("2026-08-20"), label: "Cut 25 bps", p: 0.52 },
          { t: day("2026-09-15"), label: "Hold", p: 0.6 },
        ],
      },
      decidedAt,
    );
    expect(story[1]).toBe(
      "It lost the lead for a while, took it back on September 15, 2026, 1 day before the decision, and was at 60% the day before.",
    );
  });

  it("has nothing to say without price history", () => {
    expect(oddsStory(BANKS.fed, { outcomes: [], leaders: [] }, decidedAt)).toEqual([]);
  });
});

describe("chance", () => {
  it("says a probability as a sentence would", () => {
    expect(chance(0.9714)).toBe("a 97%");
    expect(chance(0.8)).toBe("an 80%");
    expect(chance(0.11)).toBe("an 11%");
    expect(chance(0.18)).toBe("an 18%");
    expect(chance(0.08)).toBe("an 8%");
    expect(chance(0.45)).toBe("a 45%");
    // Not a rounded 100%: the market still gives the other outcomes a chance.
    expect(chance(0.996)).toBe("more than a 99%");
  });
});
