// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { analyticsAllowed, OPT_OUT_KEY, track, trackedProperties } from "@/lib/analytics";

// Sets a navigator property that jsdom doesn't have, until the test ends.
function setNavigator(name: string, value: unknown) {
  Object.defineProperty(navigator, name, { value, configurable: true });
}

afterEach(() => {
  localStorage.clear();
  delete (navigator as unknown as Record<string, unknown>).doNotTrack;
  delete (navigator as unknown as Record<string, unknown>).globalPrivacyControl;
});

describe("track", () => {
  it("turns an event and its properties into data attributes", () => {
    expect(track("reminder_added", { bank: "boj", calendar: "google" })).toEqual({
      "data-track": "reminder_added",
      "data-track-bank": "boj",
      "data-track-calendar": "google",
    });
    expect(track("printer_pressed")).toEqual({ "data-track": "printer_pressed" });
  });

  it("round-trips through the DOM, including multi-word property names", () => {
    const el = document.createElement("a");
    for (const [name, value] of Object.entries(
      track("carousel_bank_clicked", { bank: "boe", from_bank: "fed" }),
    )) {
      el.setAttribute(name, value);
    }
    expect(el.dataset.track).toBe("carousel_bank_clicked");
    expect(trackedProperties(el)).toEqual({ bank: "boe", from_bank: "fed" });
  });
});

describe("analyticsAllowed", () => {
  it("is on by default", () => {
    expect(analyticsAllowed()).toBe(true);
  });

  it("is off after opting out on the privacy page", () => {
    localStorage.setItem(OPT_OUT_KEY, "1");
    expect(analyticsAllowed()).toBe(false);
  });

  it("is off when the browser sends Do Not Track", () => {
    setNavigator("doNotTrack", "1");
    expect(analyticsAllowed()).toBe(false);
  });

  it("is off when the browser sends Global Privacy Control", () => {
    setNavigator("globalPrivacyControl", true);
    expect(analyticsAllowed()).toBe(false);
  });
});
