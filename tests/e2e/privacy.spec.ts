import type { Page } from "@playwright/test";
import { OPT_OUT_KEY } from "@/lib/analytics";
import { expect, test } from "./fixtures";

// The site must stay EU compliant without a consent banner (the CNIL's audience
// measurement exemption): no cookies or browser storage, everything through its own
// domain, and no analytics for visitors who opt out or whose browser says no.

test("analytics run without cookies or browser storage", async ({ page, context, analytics }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Remind me" }).click();
  await expect.poll(analytics.names, { timeout: 15_000 }).toContain("reminder_opened");
  expect(analytics.names()).toContain("$pageview");

  await page.goto("/boe");
  const boePageviews = () =>
    analytics
      .events()
      .filter((e) => e.event === "$pageview" && String(e.properties.$current_url).endsWith("/boe"));
  await expect.poll(() => boePageviews().length, { timeout: 15_000 }).toBeGreaterThan(0);

  // Visitors are identified only by PostHog's daily server-side hash, never by an ID
  // kept in the browser.
  for (const e of analytics.events()) {
    expect(e.properties.distinct_id, e.event).toBe("$posthog_cookieless");
  }
  expect(await context.cookies()).toEqual([]);
  const storage = await page.evaluate(() => ({
    local: Object.keys(localStorage),
    session: Object.keys(sessionStorage),
  }));
  expect(storage).toEqual({ local: [], session: [] });
});

test("events say where they come from and the visitor's country", async ({ page, analytics }) => {
  // On Vercel the route answers with the visitor's country; locally it has none.
  await page.route("**/api/country", (route) => route.fulfill({ json: { country: "FR" } }));
  await page.goto("/ecb");
  await expect.poll(analytics.names, { timeout: 15_000 }).toContain("$pageview");
  for (const e of analytics.events()) {
    expect(e.properties.environment, e.event).toBe("development"); // served from localhost
    expect(e.properties.$geoip_country_code, e.event).toBe("FR");
    expect(e.properties.$geoip_country_name, e.event).toBe("France");
  }
});

test("the country route returns only a country code", async ({ request }) => {
  const res = await request.get("/api/country");
  expect(res.headers()["cache-control"]).toContain("no-store");
  expect(await res.json()).toEqual({ country: null }); // no Vercel network locally
});

test("the browser only talks to the site's own domain", async ({ page, baseURL }) => {
  const origins = new Set<string>();
  page.on("request", (r) => {
    const url = new URL(r.url());
    if (url.protocol.startsWith("http")) origins.add(url.origin);
  });
  await page.goto("/");
  await page.getByRole("button", { name: "Remind me" }).click();
  await page.goto("/privacy");
  await page.waitForLoadState("networkidle");
  expect([...origins]).toEqual([new URL(baseURL!).origin]);
});

test.describe("no analytics when visitors say no", () => {
  const cases: Record<string, (page: Page) => Promise<unknown>> = {
    "after opting out on the privacy page": (page) =>
      page.addInitScript((key) => localStorage.setItem(key, "1"), OPT_OUT_KEY),
    "with Global Privacy Control": (page) =>
      page.addInitScript(() =>
        Object.defineProperty(navigator, "globalPrivacyControl", { value: true }),
      ),
    "with Do Not Track": (page) =>
      page.addInitScript(() => Object.defineProperty(navigator, "doNotTrack", { value: "1" })),
  };

  for (const [name, setUp] of Object.entries(cases)) {
    test(name, async ({ page, analytics }) => {
      await setUp(page);
      await page.goto("/");
      await page.getByRole("button", { name: "Remind me" }).click();
      // Long enough for posthog-js to have sent its first batch.
      await page.waitForTimeout(5_000);
      expect(analytics.requests).toEqual([]);
    });
  }
});
