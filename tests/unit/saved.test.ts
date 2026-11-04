import { afterEach, describe, expect, it, vi } from "vitest";
import { getOdds, getSettledMeetings, scoreMeeting } from "@/lib/accuracy";
import { BANK_LIST } from "@/lib/banks";
import { savedForecast, savedMeetings } from "@/lib/saved";

afterEach(() => {
  vi.unstubAllGlobals();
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
