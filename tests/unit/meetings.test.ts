import { describe, expect, it } from "vitest";
import { BANKS } from "@/lib/banks";
import { isMeetingKey, meetingKey, meetingPath, meetingUrl, monthLabel } from "@/lib/meeting-path";
import { resultSummary } from "@/lib/meetings";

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
