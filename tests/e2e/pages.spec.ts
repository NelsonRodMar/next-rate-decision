import { BANK_PAGES, expect, test } from "./fixtures";

for (const bank of BANK_PAGES) {
  test(`${bank.title} page shows the expected decision`, async ({ page }) => {
    const response = await page.goto(bank.path);
    expect(response?.status()).toBe(200);
    await expect(page).toHaveTitle(
      new RegExp(`^${bank.title}, [A-Z][a-z]+ \\d+, \\d{4}: Cut, Hold or Hike\\?$`),
    );
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(bank.title);
    // What chat previews and search results show: no odds or probability.
    await expect(page.locator('meta[name="description"]')).toHaveAttribute(
      "content",
      /^See the expected decision live for the .+ meeting, the current .+ and how often we got it right in the past\.$/,
    );
    await expect(page.locator('meta[property="og:description"]')).not.toHaveAttribute("content", /%/);

    // The prediction, the meeting badge and the countdown's announcement time.
    await expect(page.getByText(/^(Hold|Cut|Hike)( \d+\+? bps)?$/).first()).toBeVisible();
    await expect(page.getByText(new RegExp(`^${bank.committee} meeting · `))).toBeVisible();
    await expect(page.getByText(/^(Announced|Expected) [A-Z][a-z]+day, /)).toBeVisible();

    // The other banks' upcoming decisions and the FAQ, with the rate from the bank's own
    // data: this fails if a bank changes its site in a way we can no longer read.
    const strip = page.getByRole("navigation", { name: "Upcoming rate decisions" });
    await expect(strip.getByRole("link").first()).toBeAttached();
    await expect(
      page.getByRole("heading", { name: new RegExp(`^When is the next .+ meeting\\?$`) }),
    ).toBeAttached();
    const rate = page.getByRole("heading", { name: /^What is the current .+ interest rate\?$/ });
    await expect(rate).toBeAttached();
    await expect(rate.locator("+ p")).toHaveText(/ (is|has been) (around )?\d+\.\d{2}%/);
    // The odds in words, with their date, for search results and AI answers to quote.
    const next = page.getByRole("heading", { name: /^What is the next .+ rate decision\?$/ });
    await expect(next.locator("+ p")).toHaveText(
      / Polymarket traders give this (an? \d+%|more than a 99%) chance, as of [A-Z][a-z]+ \d+, \d{4}\.$/,
    );

    // The meetings to come from the bank's calendar, the next one marked: this also
    // fails if a bank changes its calendar in a way we can no longer read.
    const dates = page.getByRole("region", { name: /^Next .+ meeting dates$/ });
    await expect(dates.getByRole("listitem").first()).toBeAttached();
    await expect(dates.getByText("Next", { exact: true })).toBeAttached();
    await expect(page.getByRole("link", { name: "Privacy" })).toBeVisible();
    // Our referral link, marked as one, and sent with the site as referrer.
    await expect(page.getByRole("link", { name: "Live from Polymarket" })).toHaveAttribute(
      "rel",
      "sponsored noopener",
    );
  });
}

test("the Remind me menu offers three calendars", async ({ page }) => {
  await page.goto("/boe");
  const button = page.getByRole("button", { name: "Remind me" });
  await button.click();
  await expect(button).toHaveAttribute("aria-expanded", "true");

  await expect(page.getByRole("link", { name: "Google Calendar" })).toHaveAttribute(
    "href",
    /^https:\/\/calendar\.google\.com\/calendar\/render\?/,
  );
  await expect(page.getByRole("link", { name: "Outlook" })).toHaveAttribute(
    "href",
    /^https:\/\/outlook\.live\.com\//,
  );
  await expect(page.getByRole("link", { name: /\(\.ics\)$/ })).toHaveAttribute(
    "href",
    "/reminder/boe.ics",
  );

  await page.keyboard.press("Escape");
  await expect(page.getByRole("link", { name: "Google Calendar" })).toBeHidden();
  await expect(button).toBeFocused();
});

test.describe("Share button", () => {
  test("offers a menu to copy the link or post it", async ({ page, context, analytics }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await page.goto("/ecb");
    const button = page.getByRole("button", { name: "Share" });
    await button.click();
    await expect(button).toHaveAttribute("aria-expanded", "true");

    const x = page.getByRole("link", { name: "X", exact: true });
    await expect(x).toHaveAttribute("href", /^https:\/\/x\.com\/intent\/post\?/);
    const shared = new URL((await x.getAttribute("href"))!).searchParams;
    // The meeting's own page, so the post's preview still matches after the decision.
    expect(shared.get("url")).toMatch(/\/ecb\/\d{4}-\d{2}$/);
    expect(shared.get("text")).toMatch(/^Next ECB rate decision: (Hold|Cut|Hike).* expected at the .+ ECB meeting\.$/);
    for (const name of ["LinkedIn", "Telegram"]) {
      await expect(page.getByRole("link", { name, exact: true })).toBeVisible();
    }

    await page.getByRole("button", { name: "Copy link" }).click();
    await expect(page.getByRole("button", { name: "Link copied" })).toBeVisible();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toMatch(/\/ecb\/\d{4}-\d{2}$/);
    await expect.poll(analytics.names, { timeout: 15_000 }).toContain("share_sent");

    await page.keyboard.press("Escape");
    await expect(x).toBeHidden();
    await expect(button).toBeFocused();
  });

  test("opens the system share sheet on touch screens", async ({ page, isMobile }) => {
    test.skip(!isMobile, "touch screens only");
    // Headless Chromium has no share sheet: record what the page asks it to share.
    await page.addInitScript(() => {
      Object.defineProperty(navigator, "share", {
        value: async (data: ShareData) => {
          (window as unknown as { shared: ShareData }).shared = data;
        },
      });
    });
    await page.goto("/boj");
    await page.getByRole("button", { name: "Share" }).click();
    const shared = await page.evaluate(() => (window as unknown as { shared?: ShareData }).shared);
    expect(shared?.url).toMatch(/\/boj\/\d{4}-\d{2}$/);
    expect(shared?.text).toMatch(/^Next BoJ rate decision: /);
    await expect(page.getByRole("link", { name: "LinkedIn" })).toBeHidden();
  });
});

test.describe("meeting pages", () => {
  // The meeting the Share button links to, e.g. "/fed/2026-10".
  async function nextMeeting(page: import("@playwright/test").Page, path: string) {
    await page.goto(path);
    await page.getByRole("button", { name: "Share" }).click();
    const x = page.getByRole("link", { name: "X", exact: true });
    return new URL(new URL((await x.getAttribute("href"))!).searchParams.get("url")!).pathname;
  }

  test("the next meeting's page is live, and search engines go to the bank's page", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "the share menu is the system sheet on phones");
    const meeting = await nextMeeting(page, "/");
    expect(meeting).toMatch(/^\/fed\/\d{4}-\d{2}$/);

    const response = await page.goto(meeting);
    expect(response?.status()).toBe(200);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Next Fed Rate Decision");
    await expect(page.getByText(/^(Announced|Expected) [A-Z][a-z]+day, /)).toBeVisible();
    await expect(page.getByText(/^This page is about/)).toHaveCount(0);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      "href",
      // The site's root: the production domain, or localhost where no site URL is set.
      /^https?:\/\/[^/]+$/,
    );
    await expect(page.locator('meta[property="og:url"]')).toHaveAttribute(
      "content",
      new RegExp(`${meeting}$`),
    );
  });

  test("visitors pick how many past decisions count, and everything follows", async ({
    page,
    analytics,
    isMobile,
  }) => {
    await page.goto("/");
    const picker = page.getByRole("combobox", { name: "How many previous decisions to count" });
    const tiles = page.getByRole("list", { name: "Past Fed decisions" }).getByRole("listitem");
    await expect(picker).toHaveValue(isMobile ? "9" : "15");
    await expect(tiles).toHaveCount(isMobile ? 9 : 15);

    await picker.selectOption("3");
    await expect(tiles).toHaveCount(3);
    await expect(page.getByRole("radio", { name: /1 week before/ })).toContainText("of 3");
    await page.getByRole("button", { name: /^Brrr / }).click();
    await expect(page.getByText(/^\$100 on (each of )?our last 3 Fed predictions, /)).toBeVisible();

    await picker.selectOption("1");
    await expect(page.getByText("previous decision was:")).toBeVisible();
    await expect(page.getByText(/^\$100 on (each of )?our last 1 Fed prediction, /)).toBeVisible();

    await expect
      .poll(() => analytics.events().find((e) => e.event === "track_record_meetings_selected")?.properties, {
        timeout: 15_000,
      })
      .toMatchObject({ bank: "fed", value: "3" });
  });

  test("the accuracy section links each past decision to its page", async ({ page }) => {
    await page.goto("/ecb");
    const square = page.getByRole("list", { name: "Past ECB decisions" }).getByRole("link").last();
    const href = await square.getAttribute("href");
    expect(href).toMatch(/^\/ecb\/\d{4}-\d{2}$/);
    await square.click();
    // Past meetings are built on their first visit, with the other tests running too.
    await expect(page).toHaveURL(href!, { timeout: 20_000 });
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      /^ECB Rate Decision · [A-Z][a-z]+ \d{4}$/,
    );
  });

  test("a decided meeting shows its result and our forecast", async ({
    page,
    isMobile,
    analytics,
  }) => {
    test.skip(isMobile, "the share menu is the system sheet on phones");
    const [year, month] = (await nextMeeting(page, "/boe")).split("/")[2].split("-").map(Number);
    // The BoE meets about every six weeks: one of the three months before has a meeting.
    let found = false;
    for (let back = 1; back <= 3 && !found; back++) {
      const d = new Date(Date.UTC(year, month - 1 - back));
      const path = `/boe/${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
      const response = await page.goto(path);
      if ((await page.title()).startsWith("Page not found")) continue;
      found = true;
      expect(response?.status()).toBe(200);
      // Full month names, as people search for them.
      const monthName = d.toLocaleDateString("en-US", { month: "long", timeZone: "UTC" });
      await expect(page).toHaveTitle(
        new RegExp(`^BoE Rate Decision, ${monthName} \\d+, \\d{4}: (Hold|Cut|Hike)`),
      );
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(
        `BoE Rate Decision · ${monthName} ${d.getUTCFullYear()}`,
      );
      await expect(page.getByText(/^Rates (went down|stayed the same|went up)$/)).toBeVisible();
      await expect(page.getByText(/^We predicted .+ 1 week before/)).toBeVisible();
      // How the odds moved, in words and at each horizon, with the result marked.
      const odds = page.getByRole("region", { name: "How the odds moved before the decision" });
      await expect(odds.getByText(/^(A month before the decision|When the market opened)/)).toBeVisible();
      await expect(odds.getByRole("columnheader", { name: "1 day before" })).toBeVisible();
      await expect(odds.getByRole("rowheader", { name: /Result$/ })).toHaveCount(1);
      // Structured data, with a breadcrumb back to the bank's page.
      const jsonLd = JSON.parse(
        (await page.locator('script[type="application/ld+json"]').textContent())!,
      );
      const webPage = jsonLd["@graph"].find((g: { "@type": string }) => g["@type"] === "WebPage");
      expect(webPage.breadcrumb.itemListElement[1].item).toMatch(new RegExp(`${path}$`));
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
        "href",
        new RegExp(`${path}$`),
      );
      // Its square in the accuracy section is marked, and links to the page itself.
      await expect(page.locator('a[aria-current="page"]')).toHaveAttribute("href", path);
      await expect(
        page.getByRole("heading", { name: "When is the next Bank of England meeting?" }),
      ).toBeAttached();

      // On to the bank's next decision: the strip at the top lists only the other banks.
      await page.getByRole("link", { name: /Next BoE decision/ }).click();
      await expect(page).toHaveURL("/boe", { timeout: 20_000 });
      await expect
        .poll(() => analytics.events().find((e) => e.event === "next_decision_clicked")?.properties, {
          timeout: 15_000,
        })
        .toMatchObject({ bank: "boe", from: "result" });
    }
    expect(found, "a decided BoE meeting in the last three months").toBe(true);
  });
});

test("the .ics reminder is a real calendar file", async ({ request }) => {
  const res = await request.get("/reminder/boe.ics");
  expect(res.status()).toBe(200);
  expect(res.headers()["content-type"]).toContain("text/calendar");
  const ics = await res.text();
  expect(ics.startsWith("BEGIN:VCALENDAR\r\n")).toBe(true);
  expect(ics).toContain("SUMMARY:BoE rate decision (MPC)");

  expect((await request.get("/reminder/nope.ics")).status()).toBe(404);
  expect((await request.get("/reminder/boe.txt")).status()).toBe(404);
});

test("the Brrr pill shows what $100 would pay", async ({ page, analytics }) => {
  await page.goto("/");
  const button = page.getByRole("button", { name: /^Brrr / });
  await expect(button).toHaveAttribute("aria-expanded", "false");
  await expect(button).toContainText(/\$100 → \$[\d,.]+ if (Hold|Cut|Hike)/);
  const position = page.getByRole("link", { name: "Take this position on Polymarket" });
  await expect(position).toHaveCount(0);

  await button.click();
  await expect(button).toHaveAttribute("aria-expanded", "true");
  await expect(page.getByText(/ pays \$[\d,.]+ if it happens:/)).toBeVisible();
  await expect(position).toBeInViewport();
  await expect(page.getByRole("contentinfo")).toContainText(
    "* Past results don't predict future ones.",
  );
  // Compounded while every call was right, otherwise a fresh $100 per meeting.
  await expect(page.getByText(/^\$100 on (each of )?our last \d+ Fed predictions, /)).toBeVisible();
  await expect(position).toHaveAttribute("href", /^https:\/\/polymarket\.com\/event\/.+\?via=nextratedecision$/);
  await expect(position).toHaveAttribute("rel", "sponsored noopener");
  await expect
    .poll(() => analytics.events().find((e) => e.event === "brrr_toggled")?.properties, {
      timeout: 15_000,
    })
    .toMatchObject({ bank: "fed", state: "on" });

  // The link to Polymarket says it came from here. Answered here, without leaving for the site.
  await page.context().route("https://polymarket.com/**", (route) => route.fulfill({ body: "" }));
  await position.click();
  await expect
    .poll(() => analytics.events().find((e) => e.event === "polymarket_clicked")?.properties, {
      timeout: 15_000,
    })
    .toMatchObject({ bank: "fed", from: "brrr" });
  expect(await page.evaluate(() => localStorage.length + document.cookie.length)).toBe(0);
});

test("a bank in the upcoming strip opens its page", async ({ page }) => {
  // The strip never stops sliding otherwise, and Playwright only clicks still elements.
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const link = page
    .getByRole("navigation", { name: "Upcoming rate decisions" })
    .getByRole("link")
    .first();
  const href = await link.getAttribute("href");
  const target = BANK_PAGES.find((b) => b.path === href);
  expect(target, `strip link to ${href}`).toBeDefined();

  await link.click();
  await expect(page).toHaveURL(target!.path);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(target!.title);
});

test.describe("not-found page", () => {
  test.use({ allowedErrors: [/status of 404/] });

  test("answers 404 and links back to every bank", async ({ page }) => {
    const response = await page.goto("/no-such-page");
    expect(response?.status()).toBe(404);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "Money printer go brrr, page go 404",
    );
    const banks = page.getByRole("navigation", { name: "Central banks" }).getByRole("link");
    await expect(banks).toHaveCount(BANK_PAGES.length);
    await page.getByRole("link", { name: "Back to the home page" }).click();
    await expect(page).toHaveURL("/");
  });

  test("a meeting page that doesn't exist is not found", async ({ page }) => {
    for (const path of ["/fed/2099-01", "/nope/2026-10", "/fed/october", "/constructor/2026-10"]) {
      await page.goto(path);
      await expect(page).toHaveTitle(/^Page not found/);
      // Streamed pages keep their 200 status; Next.js tells search engines to skip them.
      await expect(page.locator('meta[name="robots"][content*="noindex"]').first()).toBeAttached();
    }
  });
});

test("the privacy page lets visitors opt out and back in", async ({ page }) => {
  await page.goto("/privacy");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Privacy");
  await expect(page.getByText("Analytics are on for this browser.")).toBeVisible();

  await page.getByRole("button", { name: "Opt out of analytics" }).click();
  await expect(page.getByText("You opted out: analytics are off for this browser.")).toBeVisible();

  await page.getByRole("button", { name: "Opt back in" }).click();
  await expect(page.getByText("Analytics are on for this browser.")).toBeVisible();
});

test("the site can be installed as an app", async ({ page }) => {
  await page.goto("/");
  // Chrome on Android offers to install it only when it reports no problem here.
  const cdp = await page.context().newCDPSession(page);
  expect(await cdp.send("Page.getInstallabilityErrors")).toEqual({ installabilityErrors: [] });
  expect((await cdp.send("Page.getAppManifest")).errors).toEqual([]);

  const manifest = await (await page.request.get("/manifest.webmanifest")).json();
  expect(manifest.display).toBe("standalone");
  expect(manifest.shortcuts.map((s: { url: string }) => s.url)).toEqual(
    BANK_PAGES.map((b) => b.path),
  );
  // iPhones read these tags instead, for Add to Home Screen.
  await expect(page.locator('meta[name="apple-mobile-web-app-title"]')).toHaveAttribute(
    "content",
    "Rate Decision",
  );
  await expect(page.locator('link[rel="apple-touch-icon"]')).toHaveCount(1);
});

test("search engines get a sitemap and robots.txt", async ({ request }) => {
  const sitemap = await (await request.get("/sitemap.xml")).text();
  for (const path of ["/boe", "/ecb", "/boj", "/rba", "/boc", "/privacy"]) {
    expect(sitemap).toContain(`${path}</loc>`);
  }
  // Past meetings' pages, e.g. /fed/2026-09.
  expect(sitemap).toMatch(/\/fed\/\d{4}-\d{2}<\/loc>/);
  const robots = await (await request.get("/robots.txt")).text();
  expect(robots).toMatch(/^Sitemap: https?:\/\/.+\/sitemap\.xml$/m);
});
