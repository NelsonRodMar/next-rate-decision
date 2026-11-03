import { afterEach, describe, expect, it, vi } from "vitest";
import { getPolicyRate } from "@/lib/rates";

// Answers fetch with the body of the first route whose key the URL contains.
function mockPages(routes: Record<string, string>) {
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string) => {
      const match = Object.keys(routes).find((key) => url.includes(key));
      return match ? new Response(routes[match]) : new Response("Not found", { status: 404 });
    }),
  );
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

// Trimmed from each bank's real response.
describe("getPolicyRate", () => {
  it("reads the Fed's target range from the New York Fed", async () => {
    mockPages({
      "markets.newyorkfed.org": JSON.stringify({
        refRates: [
          { effectiveDate: "2026-10-27", type: "EFFR", percentRate: 3.88, targetRateFrom: 3.75, targetRateTo: 4 },
        ],
      }),
    });
    expect(await getPolicyRate("fed")).toEqual({ value: "3.75% to 4.00%", asOf: "2026-10-27" });
  });

  it("reads the ECB's deposit facility rate", async () => {
    mockPages({
      "data-api.ecb.europa.eu":
        'KEY,FREQ,TIME_PERIOD,OBS_VALUE,TITLE\nFM.D.U2.EUR.4F.KR.DFR.LEV,D,2026-10-29,2.5,"Deposit facility, level"\n',
    });
    expect(await getPolicyRate("ecb")).toEqual({ value: "2.50%", asOf: "2026-10-29" });
  });

  it("reads Bank Rate from the Bank of England's database", async () => {
    mockPages({ "bankofengland.co.uk": "DATE,IUDBEDR\n26 Oct 2026,3.75\n27 Oct 2026,3.75\n" });
    expect(await getPolicyRate("boe")).toEqual({ value: "3.75%", asOf: "2026-10-27" });
  });

  it("reads the Bank of Japan's guideline from its home page", async () => {
    mockPages({
      "boj.or.jp":
        "<dt>Guideline</dt><dd>The Bank will encourage the uncollateralized overnight call rate to remain at around 1.25 percent.</dd>",
    });
    expect(await getPolicyRate("boj")).toEqual({ value: "around 1.25%" });
  });

  it("reads the RBA's cash rate target and when it last changed", async () => {
    mockPages({
      "rba.gov.au": `<tbody> <!-- year 2026 --> <tr> <th scope="row">30 Sep 2026</th> <td>+0.25</td> <td>4.60</td> </tr>
        <tr> <th scope="row">12 Aug 2026</th> <td>0.00</td> <td>4.35</td> </tr>`,
    });
    expect(await getPolicyRate("rba")).toEqual({ value: "4.60%", since: "2026-09-30" });
  });

  it("reads the Bank of Canada's policy rate from Valet", async () => {
    mockPages({
      "bankofcanada.ca/valet": JSON.stringify({ observations: [{ d: "2026-10-27", V39079: { v: "2.25" } }] }),
    });
    expect(await getPolicyRate("boc")).toEqual({ value: "2.25%", asOf: "2026-10-27" });
  });

  it("returns null when a source can't be read, so the page leaves the rate out", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    mockPages({});
    expect(await getPolicyRate("fed")).toBeNull();
    mockPages({ "boj.or.jp": "<p>A redesigned home page</p>" });
    expect(await getPolicyRate("boj")).toBeNull();
  });
});
