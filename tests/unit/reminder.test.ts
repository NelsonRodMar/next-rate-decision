import { describe, expect, it } from "vitest";
import { BANKS } from "@/lib/banks";
import type { Decision } from "@/lib/polymarket";
import { reminderIcs, reminderLinks } from "@/lib/reminder";

const decision: Decision = {
  bankId: "fed",
  meetingLabel: "October 27-28, 2026",
  meetingShortLabel: "Oct 27-28, 2026",
  announcementDate: "2026-10-28T18:00:00.000Z",
  implied: {
    label: "Hold",
    direction: "hold",
    summary: "hold interest rates steady",
    price: 0.5,
    probability: 0.9,
  },
  url: "https://polymarket.com/event/fed-decision-in-october?via=nextratedecision",
  updatedAt: "2026-10-27T09:00:00.000Z",
};

describe("reminderLinks", () => {
  const links = reminderLinks(BANKS.fed, decision);

  it("prefills a 30-minute Google Calendar event", () => {
    const params = new URL(links.google).searchParams;
    expect(params.get("text")).toBe("Fed rate decision (FOMC)");
    expect(params.get("dates")).toBe("20261028T180000Z/20261028T183000Z");
    expect(params.get("location")).toBe("https://www.nextratedecision.com/");
  });

  it("prefills an Outlook event", () => {
    const params = new URL(links.outlook).searchParams;
    expect(params.get("subject")).toBe("Fed rate decision (FOMC)");
    expect(params.get("startdt")).toBe("2026-10-28T18:00:00.000Z");
    expect(params.get("enddt")).toBe("2026-10-28T18:30:00.000Z");
  });

  it("points to the bank's .ics file", () => {
    expect(links.ics).toBe("/reminder/fed.ics");
  });

  it("drops the committee from the title when it repeats the bank's name", () => {
    const params = new URL(reminderLinks(BANKS.boj, { ...decision, bankId: "boj" }).google)
      .searchParams;
    expect(params.get("text")).toBe("BoJ rate decision");
    expect(params.get("details")).toContain("sets no fixed time");
    expect(params.get("location")).toBe("https://www.nextratedecision.com/boj");
  });
});

describe("reminderIcs", () => {
  const ics = reminderIcs(BANKS.fed, decision);
  const lines = ics.split("\r\n");

  it("is a calendar with one event and a 15-minute alarm", () => {
    expect(lines[0]).toBe("BEGIN:VCALENDAR");
    expect(lines.at(-1)).toBe("END:VCALENDAR");
    expect(lines).toEqual(
      expect.arrayContaining([
        "VERSION:2.0",
        "BEGIN:VEVENT",
        "UID:fed-20261028T180000Z@www.nextratedecision.com",
        "DTSTAMP:20261027T090000Z",
        "DTSTART:20261028T180000Z",
        "DTEND:20261028T183000Z",
        "SUMMARY:Fed rate decision (FOMC)",
        "URL:https://www.nextratedecision.com/",
        "TRIGGER:-PT15M",
        "END:VEVENT",
      ]),
    );
  });

  it("escapes text the way .ics files require", () => {
    const description = lines.find((l) => l.startsWith("DESCRIPTION:Federal"));
    expect(description).toContain("decision\\, FOMC meeting October 27-28\\, 2026.");
    expect(description).toContain("\\n\\nLive odds and countdown:");
    // Lines end with CRLF only: no bare newlines inside them.
    expect(lines.every((l) => !l.includes("\n") && !l.includes("\r"))).toBe(true);
  });
});
