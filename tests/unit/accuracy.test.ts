import { afterEach, describe, expect, it, vi } from "vitest";
import { getCalls } from "@/lib/accuracy";

afterEach(() => {
  vi.unstubAllGlobals();
});

const DAY = 86_400;
// The market closed on December 10, 2026 at midnight UTC.
const closedAt = Date.UTC(2026, 11, 10) / 1000;
const market = (title: string, token: string) => ({
  groupItemTitle: title,
  outcomePrices: JSON.stringify(title === "Hike" ? ["1", "0"] : ["0", "1"]),
  clobTokenIds: JSON.stringify([token, `${token}-no`]),
  closedTime: "2026-12-10 00:00:00+00",
});
const event = {
  slug: "fed-decision-in-december",
  title: "Fed Decision in December?",
  description: "",
  endDate: "2026-12-09T00:00:00Z",
  markets: [market("Hike", "hike-token"), market("Hold", "hold-token")],
} as unknown as Parameters<typeof getCalls>[0];

// Daily prices from 40 days before the close, in the Data API's format.
const point = (daysBefore: number, price: number) => ({
  timestamp: closedAt - daysBefore * DAY,
  price,
  resolution_seconds: DAY,
});
const days = Array.from({ length: 40 }, (_, i) => 40 - i);
const prices = {
  // Hold leads until two weeks before, then Hike takes over.
  "hike-token": days.map((d) => point(d, d > 14 ? 0.3 : 0.8)),
  "hold-token": days.map((d) => point(d, d > 14 ? 0.7 : 0.2)),
};

describe("getCalls", () => {
  it("reads daily prices from the Data API, every page, for the leader at each horizon", async () => {
    const urls: URL[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: string) => {
        const url = new URL(input);
        urls.push(url);
        const all = prices[url.searchParams.get("token_id") as keyof typeof prices];
        // Two pages, to follow the cursor.
        const second = url.searchParams.get("cursor") === "page-2";
        return Response.json({
          data: second ? all.slice(20) : all.slice(0, 20),
          pagination: { has_more: !second, next_cursor: second ? null : "page-2" },
        });
      }),
    );

    const calls = await getCalls(event);

    expect(calls?.map((c) => c?.title)).toEqual(["Hold", "Hike", "Hike"]);
    expect(calls?.[1]?.p).toBe(0.8);
    expect(urls).toHaveLength(4);
    for (const url of urls) {
      expect(url.origin + url.pathname).toBe("https://data-api.polymarket.com/v2/prices-history");
      expect(url.searchParams.get("interval")).toBe("max");
      expect(url.searchParams.get("bucket_seconds")).toBe(String(DAY));
    }
  });

  it("has no calls when a price history can't be read", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => Response.json({ error: "gone" }, { status: 410 })),
    );
    vi.spyOn(console, "warn").mockImplementation(() => {});
    expect(await getCalls({ ...event, slug: "another" } as typeof event)).toBeNull();
  });
});
