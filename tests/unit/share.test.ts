import { describe, expect, it } from "vitest";
import { BANKS } from "@/lib/banks";
import type { Decision } from "@/lib/polymarket";
import { shareLinks } from "@/lib/share";

const decision: Decision = {
  bankId: "boe",
  meetingLabel: "November 5, 2026",
  meetingShortLabel: "Nov 5, 2026",
  announcementDate: "2026-11-05T12:00:00.000Z",
  implied: {
    label: "Cut 25 bps",
    direction: "cut",
    summary: "cut interest rates by 25 basis points",
    probability: 0.684,
  },
  url: "https://polymarket.com/event/bank-of-england-decision-in-november?via=nextratedecision",
  updatedAt: "2026-10-27T09:00:00.000Z",
};

describe("shareLinks", () => {
  const share = shareLinks(BANKS.boe, decision);
  const link = (network: string) => share.links.find((l) => l.network === network)!.href;

  it("shares the bank's page with its current forecast", () => {
    expect(share.url).toBe("https://www.nextratedecision.com/boe");
    expect(share.title).toBe("Next BoE Rate Decision");
    expect(share.text).toBe(
      "Next BoE rate decision: Cut 25 bps expected at the November 5, 2026 MPC meeting.",
    );
  });

  it("shares the home page for the Fed", () => {
    expect(shareLinks(BANKS.fed, { ...decision, bankId: "fed" }).url).toBe(
      "https://www.nextratedecision.com",
    );
  });

  it("prefills each network with the text and link", () => {
    const x = new URL(link("x")).searchParams;
    expect(x.get("text")).toBe(share.text);
    expect(x.get("url")).toBe(share.url);
    expect(x.get("via")).toBe("NxtRateDecision");

    const linkedin = new URL(link("linkedin")).searchParams;
    expect(linkedin.get("shareActive")).toBe("true");
    expect(linkedin.get("text")).toBe(`${share.text} ${share.url}`);
    const telegram = new URL(link("telegram")).searchParams;
    expect(telegram.get("url")).toBe(share.url);
    expect(telegram.get("text")).toBe(share.text);
  });

  it("offers X, LinkedIn and Telegram, linking to their own share pages", () => {
    expect(share.links.map((l) => l.network)).toEqual(["x", "linkedin", "telegram"]);
    for (const { href } of share.links) {
      expect(href).toMatch(/^https:\/\/(x\.com|www\.linkedin\.com|t\.me)\//);
    }
  });
});
