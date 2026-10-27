import { gunzipSync } from "node:zlib";
import { test as base, expect, type Request } from "@playwright/test";

export { expect };

// Each bank's page and the title it shows.
export const BANK_PAGES = [
  { path: "/", title: "Next Fed Rate Decision", committee: "FOMC" },
  { path: "/boe", title: "Next BoE Rate Decision", committee: "MPC" },
  { path: "/ecb", title: "Next ECB Rate Decision", committee: "ECB" },
  { path: "/boj", title: "Next BoJ Rate Decision", committee: "BoJ" },
  { path: "/rba", title: "Next RBA Rate Decision", committee: "RBA" },
  { path: "/boc", title: "Next BoC Rate Decision", committee: "BoC" },
];

export type AnalyticsEvent = { event: string; properties: Record<string, unknown> };

// The events in a request posthog-js sent to /ingest: {"batch": [...]}, usually gzipped.
function sentEvents(request: Request): AnalyticsEvent[] {
  const body = request.postDataBuffer();
  if (!body?.length) return [];
  const gzipped = body[0] === 0x1f && body[1] === 0x8b;
  const data = JSON.parse((gzipped ? gunzipSync(body) : body).toString());
  return Array.isArray(data) ? data : (data.batch ?? [data]);
}

type Fixtures = {
  // Analytics requests the page sent; they are answered here and never reach PostHog.
  analytics: { requests: Request[]; events: () => AnalyticsEvent[]; names: () => string[] };
  // Console errors a test expects, e.g. the 404 status of the not-found page.
  allowedErrors: RegExp[];
};

export const test = base.extend<Fixtures>({
  allowedErrors: [[], { option: true }],

  analytics: [
    async ({ page }, use) => {
      // posthog-js drops events from browsers that look automated, so the test
      // browser passes for a regular Chrome.
      await page.addInitScript(() => {
        Object.defineProperty(Navigator.prototype, "webdriver", { get: () => false });
        const real = Object.getOwnPropertyDescriptor(Navigator.prototype, "userAgentData")?.get;
        if (!real) return;
        Object.defineProperty(Navigator.prototype, "userAgentData", {
          get() {
            const data = real.call(this);
            return new Proxy(data, {
              get: (target, key) => {
                if (key === "brands") {
                  return target.brands.map((b: { brand: string }) => ({
                    ...b,
                    brand: b.brand.replace("HeadlessChrome", "Google Chrome"),
                  }));
                }
                const value = Reflect.get(target, key);
                return typeof value === "function" ? value.bind(target) : value;
              },
            });
          },
        });
      });
      const requests: Request[] = [];
      await page.route("**/ingest/**", (route) => {
        // Scripts (web vitals) load through the proxy as usual; they carry no data.
        if (new URL(route.request().url()).pathname.startsWith("/ingest/static/")) {
          return route.fallback();
        }
        requests.push(route.request());
        return route.fulfill({ contentType: "application/json", body: "{}" });
      });
      const events = () => requests.flatMap(sentEvents);
      await use({ requests, events, names: () => events().map((e) => e.event) });
    },
    { auto: true },
  ],

  // Fails the test if the page logs an error or throws.
  page: async ({ page, allowedErrors }, use) => {
    const errors: string[] = [];
    page.on("console", (m) => {
      if (m.type() === "error" && !allowedErrors.some((re) => re.test(m.text()))) {
        errors.push(m.text());
      }
    });
    page.on("pageerror", (e) => errors.push(e.message));
    await use(page);
    expect(errors, "errors in the browser console").toEqual([]);
  },
});
