<div align="center">

<img src="public/brand/logo.svg" alt="Next Rate Decision logo" width="96" height="96">

# Next Rate Decision

**See where interest rates are heading at the next central bank meetings.**

[Website](https://www.nextratedecision.com) · [Follow on X](https://x.com/NxtRateDecision)

![Next.js 16](https://img.shields.io/badge/Next.js-16-000000?logo=nextdotjs&logoColor=white)
![React 19](https://img.shields.io/badge/React-19-149eca?logo=react&logoColor=white)
![Tailwind CSS 4](https://img.shields.io/badge/Tailwind_CSS-4-38bdf8?logo=tailwindcss&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178c6?logo=typescript&logoColor=white)

<br>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/screenshot-dark.png">
  <img src="docs/screenshot-light.png" alt="The Fed page showing Hold for the October 27-28, 2026 FOMC meeting under the US flag, a countdown to the announcement with Remind me and Share buttons, and the other banks' next decisions in a strip in the header" width="820">
</picture>

</div>

## Central banks

Each bank has its own page, with meeting dates as the bank's official calendar lists them and a countdown in the bank's own time zone.

| Bank | Page | Decision announced | Forecast covers | Official dates |
| --- | --- | --- | --- | --- |
| 🇺🇸 Federal Reserve (FOMC) | [`/`](https://www.nextratedecision.com) | 2:00 p.m. ET | Federal funds target range | [FOMC calendar](https://www.federalreserve.gov/monetarypolicy/fomccalendars.htm) |
| 🇬🇧 Bank of England (MPC) | [`/boe`](https://www.nextratedecision.com/boe) | 12:00 p.m. UK time | Bank Rate | [MPC dates](https://www.bankofengland.co.uk/monetary-policy/upcoming-mpc-dates) |
| 🇪🇺 European Central Bank | [`/ecb`](https://www.nextratedecision.com/ecb) | 2:15 p.m. Frankfurt time | Deposit facility rate | [Meeting calendar](https://www.ecb.europa.eu/press/calendars/mgcgc/html/index.en.html), [meeting accounts](https://www.ecb.europa.eu/press/accounts/html/index.en.html) |
| 🇯🇵 Bank of Japan | [`/boj`](https://www.nextratedecision.com/boj) | Around 12:00 p.m. Tokyo time (no fixed time) | Short-term policy interest rate | [MPM schedule](https://www.boj.or.jp/en/mopo/mpmsche_minu/index.htm) |
| 🇦🇺 Reserve Bank of Australia | [`/rba`](https://www.nextratedecision.com/rba) | 2:30 p.m. Sydney time | Cash rate target | [Board meeting schedules](https://www.rba.gov.au/schedules-events/board-meeting-schedules.html) |
| 🇨🇦 Bank of Canada | [`/boc`](https://www.nextratedecision.com/boc) | 9:45 a.m. ET | Target for the overnight rate | [Announcement schedule](https://www.bankofcanada.ca/core-functions/monetary-policy/key-interest-rate/) |

`/fed` redirects to the home page.

## Features

### On every bank page

- **The expected decision at a glance.** The most likely outcome (cut, hold or hike, with its size) from live Polymarket prices, colored green, blue or red, with a matching background glow, under the bank's flag and name.
- **Countdown to the announcement**, correct across daylight saving time. The Bank of Japan sets no fixed time, so its page shows the usual time as an estimate ("Expected … around 12:00 PM Tokyo time").
- **Remind me.** Adds the announcement to Google Calendar, Outlook, or Apple Calendar and others through an `.ics` file, with a reminder 15 minutes before.
- **Share.** Shares the meeting's own page (see [Meeting pages](#meeting-pages)) with its current forecast in the text ("Next BoE rate decision: Cut 25 bps expected at the November 5, 2026 MPC meeting."): the phone's own share sheet on touch screens, elsewhere a menu to copy the link or post it on X, LinkedIn or Telegram. Plain links, so no social network scripts load on the site. Both menus show each service's logo.
- **Brrr.** A pill, with dollar bills flying out like the 404 page's money printer, that shows what $100 on Polymarket would pay on the expected outcome at its current price. Pressing it adds the profit, what $100 on our forecast a week before past meetings would have made (with the winnings rolled over while every call was right, otherwise a fresh $100 per meeting, losses included), and a link to take the position on Polymarket. It's closed on every visit and nothing is stored in the browser.
- **Live from Polymarket.** A badge in the footer links to the meeting's market.
- **Track record.** How often the market's most likely outcome matched the bank's decision one month, one week and one day before, over the bank's most recent meetings: 15 at first, 9 on phones so they fit on one line (fewer where Polymarket's history is shorter), or as many as a visitor picks, and the Brrr pill's figures follow. Each past decision is a tile with its official meeting dates, linking to its meeting page.
- **Meeting dates.** The meetings still to come this year and next, as the bank's calendar lists them, each a small calendar page under its year, the next one marked in the color of its forecast, and when decisions are announced ("Next RBA meeting dates"), so the pages answer searches such as "when is the next RBA meeting". Past decisions are in the track record.
- **FAQ.** The next decision with the market's odds and their date ("Polymarket traders give this a 97% chance, as of November 30, 2026."), the bank's current rate (from its own data, with the date it applies to), its last decision with that year's tally ("Its decisions in 2026 so far: 5 hikes and 2 holds."), and when the next decision is announced, plus bank-specific answers: which rate the forecast covers (ECB, Bank of Japan, RBA, Bank of Canada) and how the Bank of Japan's smaller moves are counted. Questions use the names people search for: "When is the next Bank of England meeting?", not the MPC.

### Meeting pages

Every meeting has its own page, `/<bank>/<YYYY-MM>` (the month of the decision in the bank's time zone, e.g. `/fed/2026-10`), so a shared link keeps a matching preview after the bank's page has moved on to its next meeting.

- **Before the decision** it shows the same live forecast as the bank's page. Its canonical link points to the bank's page, so the two don't compete in search results.
- **After the decision** it shows the result, our forecast a week before (the market's most likely outcome then, as in the track record) with ✓ or ✗, a button with a red Live sign to the bank's next decision and its date (the strip at the top lists only the other banks), how the odds moved (in words from a month before, such as when the eventual favorite took the lead, and each outcome's odds 1 month, 1 week and 1 day before), the track record with this meeting's tile marked, and the bank's FAQ, which leads on to its next meeting. Its title and heading use full month names ("Fed Rate Decision, September 15-16, 2026: Hike 25 bps"), as people search for them. Its share image shows the same. It becomes a page of its own for search engines, listed in the sitemap.
- **Between the announcement and Polymarket settling the market** (usually a few hours), it says the decision is out and the result is coming, with the same button.
- The Share button links here, and the track record's tiles link to past meetings. The next meeting's page and share image are built ahead; past meetings are built on their first visit, then cached, so a slow Polymarket can't fail a deploy. Any other `/<word>/<word>` address is not found.

### Across the site

- **Upcoming decisions carousel.** Under the header, the other banks' next decisions slide past in date order, each with its flag, meeting dates and expected outcome, and each linking to its page. It never ends, pauses on hover, and has arrows on larger screens; on phones it is a row to swipe. The bank being viewed is left out, since the page below covers it.
- **Runs itself.** Once a meeting's market resolves, the page moves to the bank's next meeting. Open tabs refresh every minute without a reload.
- **Light and dark.** Follows the visitor's system setting.
- **Installable app.** Phones can add the site to the home screen, where it opens full screen as "Rate Decision": Chrome on Android offers it on its own, and on iPhone it is Share → Add to Home Screen (the Share button opens that same sheet). On Android, a long press on the icon jumps straight to any bank. Manifest in `app/manifest.ts`, iPhone tags and theme color in `app/layout.tsx`.
- **Built to be shared.** A live Open Graph image per bank (expected outcome, meeting dates) and one per meeting (the result once decided), page titles with the decision day and year (as people search for them) asking "Cut, Hold or Hike?" rather than giving the answer, descriptions that say what the page offers (neither mentions odds), JSON-LD (web page and FAQ; past meetings add a breadcrumb back to the bank's page), `sitemap.xml` (bank pages and every decided meeting's page), `robots.txt` and favicons.
- **Home link and social.** The logo and name in the header link to the home page; the footer links to [@NxtRateDecision](https://x.com/NxtRateDecision) on X.
- **Accessible.** Keyboard-friendly links, labels for screen readers, and no automatic motion for visitors who prefer reduced motion.

## Roadmap

- [x] Federal Reserve (FOMC), United States
- [x] Bank of England (MPC), United Kingdom
- [x] European Central Bank, euro area
- [x] Bank of Japan
- [x] Reserve Bank of Australia
- [x] Bank of Canada
- [ ] More to come

## How it works

```mermaid
flowchart LR
  G["Polymarket Gamma API<br/>open and resolved decision markets"] --> N["Next meeting<br/>lib/polymarket.ts"]
  F["Official calendars<br/>Fed, BoE, ECB, BoJ, RBA, BoC"] --> N
  F --> A["Track record, past meetings<br/>lib/accuracy.ts"]
  R["Official rate data<br/>NY Fed, ECB, BoE, BoJ, RBA, BoC"] --> Q["Current rate<br/>lib/rates.ts"]
  Q --> P
  G --> A
  C["Polymarket Data API<br/>price history"] --> A
  S["Saved Polymarket data<br/>data/polymarket.json"] --> A
  S -->|if Polymarket fails| N
  S -->|if a bank's site fails| F
  N --> P["Pages, carousel,<br/>share images, metadata"]
  A --> P
```

No API keys or database: every source is public. What Polymarket already told us is kept in [`data/polymarket.json`](data/polymarket.json): settled meetings, which never change, and each bank's last forecast, along with each bank's official calendar from the start of the year. `npm run polymarket` updates it, and so does a [daily GitHub Action](.github/workflows/polymarket.yml), which commits that one file straight to `main` and sends an email through a GitHub mention. So past pages and builds don't depend on Polymarket, and if it stops answering, requests give up after 5 seconds and pages show the last forecast with its date, and the Brrr pill with the last price, until it's back. If a meeting's decision comes out during the outage, the page says so and hides the pill. Other data is cached in the server's memory (and in the pages and images built at deploy), so traffic never multiplies requests to the sources; a new deploy starts from scratch.

| Data | Source | Refreshed |
| --- | --- | --- |
| Expected decision and probability | Polymarket Gamma API | Every minute |
| Meeting dates | Each bank's official calendar, or its copy in `data/polymarket.json` while the bank's site can't be read | Daily |
| Past results (track record, meeting pages, sitemap) | `data/polymarket.json`, plus any newer ones from the Polymarket Gamma API | Hourly |
| Forecasts and odds before each past decision | `data/polymarket.json`, or the Polymarket Data API (daily price history) for meetings not saved yet | Once per settled meeting: it no longer changes |
| Current rate | Each bank's own data: the New York Fed's rates API, the ECB Data Portal, the Bank of England's database, the Bank of Japan's home page, the RBA's cash rate page and the Bank of Canada's Valet API | Hourly |

Meeting dates come from the bank's calendar first, then from the dates in the market's description, then from the decision day alone. If a bank's market can't be loaded, it is left out of the carousel; if the track record can't be computed, that section is hidden rather than breaking the page; if a bank's rate can't be read, the FAQ leaves that question out.

If a bank's site can't be read (it is down, blocks the request, or answers with a page that lists no meetings), its pages use the copy of its calendar saved in `data/polymarket.json`, the log notes it, and the next request tries again a few minutes later; the build never fails because of it. Only without a saved copy do pages fall back to the market's description, then to the decision day, and the meeting dates section is hidden. Requests to the banks' sites identify the site (`Next Rate Decision (+https://www.nextratedecision.com)`), since some block anonymous scripts: the RBA rejects Node's default user agent.

## Deploy on Vercel

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2FNelsonRodMar%2Fnext-rate-decision&env=NEXT_PUBLIC_SITE_URL,NEXT_PUBLIC_POSTHOG_KEY&envDescription=Public%20URL%20of%20the%20site%2C%20e.g.%20https%3A%2F%2Fwww.nextratedecision.com&envLink=https%3A%2F%2Fgithub.com%2FNelsonRodMar%2Fnext-rate-decision%2Fblob%2Fmain%2F.env.example)

1. Click **Deploy with Vercel** above: it imports the repository and asks for `NEXT_PUBLIC_SITE_URL` along the way. (Vercel doesn't read `.env.example`, so importing through **Add New… → Project** asks for nothing; add the variable under **Settings → Environment Variables** instead.) The Next.js preset is detected automatically; keep the default build settings.
2. Once a custom domain is attached, set `NEXT_PUBLIC_SITE_URL` to the domain visitors land on (for example `https://www.nextratedecision.com`, not an apex domain that redirects to it) for **Production** and **Preview**, then redeploy: it is read at build time. A production build without it prints a warning in the build log.
3. Deploy. Production builds come from `main`; every other branch gets a preview URL.

| Variable | Required | Description |
| --- | --- | --- |
| `NEXT_PUBLIC_SITE_URL` | Yes, once a custom domain is attached | Public URL used for canonical links, Open Graph tags, the sitemap and calendar reminders. Defaults to `https://$VERCEL_PROJECT_PRODUCTION_URL` on Vercel (the shortest production domain, which may be an apex that only redirects) and `http://localhost:3000` locally. A trailing slash is ignored. |
| `NEXT_PUBLIC_POSTHOG_KEY` | No | PostHog project API key (starts with `phc_`) for cookieless analytics; see [Analytics](#analytics). Without it, no analytics code runs. |

## X account

[`.github/workflows/x-posts.yml`](.github/workflows/x-posts.yml) sends reminders by Telegram, to copy and post on X by hand: a week before a bank's decision, on the eve of it, and its result, right or wrong. They only talk about the rate decision, and each says when to post it (the morning of the decision, or the evening before for the BoJ and the RBA, which announce overnight in Europe). There's no X API.

GitHub can start scheduled jobs hours late, so the job is set for 23:17 UTC and each post is due over a window: the decision-day one during the last 36 hours, the week-before one from 7 days out, a result for 4 days after its market settles. The posts already sent are kept in the `next-rate-decision` Global Config store, so each goes out once; only this job reads or writes it, and the site doesn't use it. If the list can't be read, nothing is sent. If Polymarket, Telegram or the store fails, the run is marked as failed, so GitHub reports it.

It needs three repository secrets: `TELEGRAM_BOT_TOKEN`, from Telegram's @BotFather, `TELEGRAM_CHAT_ID`, and `VERCEL_TOKEN`, a Vercel access token for the team. Run the workflow by hand with "test" on to check all three: it reads and saves the sent list unchanged, then sends a sample message.

## Analytics

Audience measurement uses [PostHog](https://posthog.com) in cookieless mode, so the site needs no consent banner (the CNIL exempts anonymous audience measurement from consent). Visitors can opt out on [`/privacy`](app/privacy/page.tsx), and analytics stay off when the browser sends Do Not Track or Global Privacy Control.

- **Set up once in PostHog** (EU cloud, eu.posthog.com): turn on **cookieless server hash mode** under Project settings → Web analytics (events sent in cookieless mode are dropped otherwise), and turn on **Discard client IP data**. Then set `NEXT_PUBLIC_POSTHOG_KEY` on Vercel and redeploy.
- **What runs** ([`instrumentation-client.ts`](instrumentation-client.ts)): pageviews, web vitals and the events below. No cookies or browser storage, no session replay, autocapture, heatmaps or surveys, and no remote config, so nothing can be switched on from the PostHog dashboard. Requests go through `/ingest` on the site's own domain to PostHog EU (rewrites in [`next.config.ts`](next.config.ts)). PostHog loads once the page has loaded and the browser is idle, so it never slows the page down; clicks made before that are queued and sent with the rest.
- **Production only, by default**: every event carries `environment` (`production` on the site's own domain, `development` on localhost, `preview` anywhere else; see `analyticsEnvironment()` in [`lib/analytics.ts`](lib/analytics.ts)). PostHog's "Filter out internal and test users" keeps only `environment = production` and is on by default, so local testing and preview deployments never mix with real visitors. Preview deployments send nothing anyway (the key is set for Production only), and the tests intercept every request.
- **Country**: PostHog can't geolocate cookieless events (it drops the IP before GeoIP, [PostHog#48660](https://github.com/PostHog/posthog/issues/48660)), so [`app/api/country/route.ts`](app/api/country/route.ts) returns the country code Vercel reads at its edge (`x-vercel-ip-country`), and events carry it as `$geoip_country_code` / `$geoip_country_name`. No IP address is read or stored.
- **Adding an event**: spread `track("event_name", { prop: "value" })` from [`lib/analytics.ts`](lib/analytics.ts) onto the clickable element; it works in server components too. Update the list below and the privacy page when you add one.

| Event | When | Properties |
| --- | --- | --- |
| `reminder_opened` | Remind me menu opened | `bank` |
| `reminder_added` | A calendar picked in that menu | `bank`, `calendar` (`google`, `outlook`, `ics`) |
| `share_opened` | Share pressed (the share sheet on phones, the menu elsewhere) | `bank` |
| `share_sent` | A way to share picked in that menu | `bank`, `network` (`copy`, `x`, `linkedin`, `telegram`) |
| `carousel_bank_clicked` | A bank opened from the carousel (not swipes) | `bank`, `from_bank` |
| `track_record_horizon_selected` | 1 month / 1 week / 1 day before chosen | `bank`, `horizon` |
| `track_record_meetings_selected` | How many past decisions to count picked | `bank`, `value` |
| `past_meeting_clicked` | A past meeting opened from the accuracy section | `bank`, `meeting` (e.g. `2026-09`) |
| `next_decision_clicked` | The Live button to the bank's next decision, on a past meeting's page | `bank`, `from` (`result`, or `pending` before the market settles) |
| `brrr_toggled` | The Brrr pill pressed | `bank`, `state` (`on`, `off`) |
| `polymarket_clicked` | A link to Polymarket: in the footer or the Brrr panel | `bank`, `from` (`footer`, `brrr`) |
| `printer_pressed` | The 404 page's money printer pressed | |
| `anthem_played` | The 404 page's song link | |
| `not_found_bank_clicked` | A bank opened from the 404 page | `bank` |

## Local development

Requires Node.js 24 (the version Vercel runs).

```bash
npm install
cp .env.example .env   # optional
npm run dev            # http://localhost:3000
```

If a style change (for example a new animation in `app/globals.css`) doesn't show up, restart `npm run dev`.

| Script | What it does |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` | Production build |
| `npm run start` | Serve the production build |
| `npm run lint` | ESLint |
| `npm test` | Unit tests (Vitest); `npm run test:watch` reruns them on save |
| `npm run test:e2e` | End-to-end tests (Playwright) against a production build |
| `npm run test:latency` | Page speed and what breaks when Polymarket is down, slow or silent; runs on pull requests to `main` |
| `npm run x-posts -- preview [date]` | Prints the X posts due on a date, without sending anything |
| `npm run polymarket` | Saves newly settled meetings and new forecasts to `data/polymarket.json` |
| `npm run check` | All of the above; runs automatically before every `git push` |
| `npm run brand` | Regenerate icons and social images from the logo |

### Tests

`git push` runs `npm run check` first (a [husky](https://typicode.github.io/husky/) hook set up by `npm install`) and stops if anything fails. It takes under a minute. In an emergency, `git push --no-verify` skips it. GitHub runs the same check on every pull request and push to `main` ([`.github/workflows/check.yml`](.github/workflows/check.yml)), so a skipped hook still shows up as a failed check. Pushes that only update `data/polymarket.json` skip it.

`main` only changes through pull requests, and `check` and `latency` must pass before one is merged (the "Protect main" ruleset in the repository settings). The repository owner can still merge past a check that failed because of live data. The daily data update is the only exception: [`polymarket.yml`](.github/workflows/polymarket.yml) pushes `data/polymarket.json` straight to `main` with a deploy key, from the `DATA_DEPLOY_KEY` repository secret.

Claude reviews each pull request once, when it's opened or marked ready, and posts any bugs it finds as comments ([`.github/workflows/review.yml`](.github/workflows/review.yml)). Comment `@claude review` on the pull request for another pass. Dependabot pull requests and text-only changes are skipped. It needs a `CLAUDE_CODE_OAUTH_TOKEN` repository secret, from `claude setup-token`.

Dependencies stay on their latest stable versions: [Dependabot](.github/dependabot.yml) opens a pull request every Monday (and right away for security fixes), and each one must pass the same check before it is merged. TypeScript 7 and ESLint 10 are held back until the lint tooling supports them; `@types/node` follows the Node.js major in `engines`.

- **Unit tests** ([`tests/unit`](tests/unit)) cover the logic in `lib/`: time zones and daylight saving time, reading each bank's calendar page and current rate, Polymarket odds, meeting addresses, result wording and the story of how the odds moved, calendar reminders, share links and analytics helpers. They never touch the network.
- **End-to-end tests** ([`tests/e2e`](tests/e2e)) build the site and open it in Chromium, on a desktop and a phone screen: every bank page, the Remind me and Share menus, the `.ics` file, meeting pages (live, decided, not found), the 404 and privacy pages, the sitemap. Page data comes live from Polymarket and the central banks, so they need an internet connection.
- **EU compliance** ([`tests/e2e/privacy.spec.ts`](tests/e2e/privacy.spec.ts)): no cookies or browser storage, the browser only talks to the site's own domain, events carry no browser ID, and nothing is sent after an opt-out, with Do Not Track or with Global Privacy Control. Analytics requests are intercepted and never reach PostHog.

- **Latency** ([`scripts/check-latency.mjs`](scripts/check-latency.mjs)): how fast pages load, and that nothing breaks, with Polymarket healthy, down, failing, slow or silent, and when deploying during an outage. It takes a few minutes, so it runs on pull requests and pushes to `main`, not before each push.

The first time, install the test browser with `npx playwright install chromium`.

## Project structure

| Path | What it does |
| --- | --- |
| `app/page.tsx`, `app/boe/`, `app/ecb/`, `app/boj/`, `app/rba/`, `app/boc/` | One page per bank (the Fed on `/`) |
| `app/[bank]/[meeting]/` | One page and share image per meeting, e.g. `/fed/2026-10` |
| `app/**/opengraph-image.tsx` | Live share image per bank |
| `app/manifest.ts`, `app/icon.svg`, `app/favicon.ico`, `app/apple-icon.png` | App manifest and icons |
| `lib/banks.ts` | One entry per central bank: names, flag, committee, time zone, announcement time, FAQ, Polymarket filters, calendar |
| `lib/polymarket.ts` | Finds a bank's next unresolved meeting, its expected outcome and announcement time; builds Polymarket links |
| `lib/rates.ts` | Reads each bank's current policy rate from its own data |
| `lib/calendars/` | Reads meeting dates from each bank's official calendar; `index.ts` has the shared helpers (`fetchCalendarPage()`, `calendarUnavailable()`, `listed()`) and `officialCalendar()`, which falls back to the saved copy |
| `lib/accuracy.ts` | Each bank's settled meetings, the market's forecast before each, for the track record |
| `lib/track-record.ts`, `components/track-record.tsx` | What the track record adds up to, for the number of meetings a visitor picks |
| `lib/degen.ts`, `components/degen.tsx`, `components/bills.tsx` | The Brrr pill: what $100 would pay, its panel, and the dollar bills it shares with the 404 page |
| `lib/saved.ts`, `lib/odds.ts` | Reads `data/polymarket.json` (meetings, forecasts and calendars), and the shape of a meeting's odds |
| `lib/meetings.ts`, `lib/meeting-path.ts` | What a meeting page shows (upcoming, decided or awaiting settlement) and meeting addresses |
| `lib/time.ts` | Time-zone helpers |
| `lib/reminder.ts`, `app/reminder/[file]/route.ts`, `components/add-to-calendar.tsx` | The Remind me button: Google Calendar and Outlook links, and the `.ics` file |
| `lib/meeting-dates.ts`, `components/meeting-dates.tsx` | The upcoming meeting dates section, and the last decision in the FAQ |
| `lib/share.ts`, `components/share-button.tsx` | The Share button: share text and links for each network |
| `lib/analytics.ts`, `instrumentation-client.ts`, `app/privacy/` | Cookieless PostHog analytics, the `track()` helper and the privacy page with its opt-out |
| `app/not-found.tsx`, `components/money-printer.tsx` | The money-printer 404 page |
| `lib/site.ts` | Site name, URL and X account |
| `lib/theme.ts` | Colors and icons for cut, hold and hike |
| `components/decision-page.tsx` | The page layout, header, footer, metadata and JSON-LD, shared by every bank |
| `components/result-page.tsx` | A decided meeting's page |
| `components/decisions-strip.tsx`, `components/carousel.tsx` | The upcoming-decisions carousel |
| `lib/flags.ts`, `components/flag.tsx` | Flag shapes (plain data, also used by the banner script) and their SVG components |
| `components/` (others) | Countdown, track record, share image, logo and the client auto-refresh |
| `scripts/generate-brand.mjs` | Renders every logo asset |
| `scripts/update-polymarket.mts` | Updates `data/polymarket.json` |
| `tsconfig.snapshot.json`, `scripts/next-cache-stub.ts` | Let that script run outside Next.js |
| `scripts/check-latency.mjs`, `scripts/polymarket-faults.cjs` | `npm run test:latency`, and how it makes Polymarket fail |
| `lib/x-posts.ts`, `scripts/x-posts.mts` | The X account's posts: their text and the Telegram message |
| `.github/workflows/` | `check.yml` (tests), `review.yml` (Claude review), `polymarket.yml` (daily data update), `x-posts.yml` (X posts by Telegram), `speed.yml` (timing from GitHub's servers, run by hand) |

## Adding a central bank

1. Check that Polymarket lists the bank's decisions as a recurring series with the usual outcomes ("25 bps decrease", "No change", …, or direction-only "Increase" / "No Change" / "Decrease"). Older markets are often spread over other series or tags: list every filter needed.
2. Write a reader for the bank's official calendar in `lib/calendars/<id>.ts`, returning its meetings with `calendarMeeting()`. Copy an existing reader's shape: load pages with `fetchCalendarPage()`, check what it found with `listed()`, and let the cached function fall back to `calendarUnavailable()` instead of throwing. Include past meetings if the bank publishes them, so the track record shows official dates. Add a test with a sample of the page to `tests/unit/calendars.test.ts`.
3. Add the bank to `BANKS` and `BANK_LIST` in `lib/banks.ts`: names, flag (add its shapes to `lib/flags.ts`), committee (and `meetingName` if people call its meetings something else, as with the Bank of England), time zone, announcement time (marked `approximate` if the bank sets none), the name of its policy rate, Polymarket filters, calendar and any bank-specific FAQ.
4. Add a reader for its current rate to `SOURCES` in `lib/rates.ts`, from the bank's own data, and a test with a sample of the response to `tests/unit/rates.test.ts`.
5. Copy `app/boe/` to `app/<id>/` and change the bank id in both files.
6. Run `npm run polymarket` to save its past meetings, first forecast and calendar.

The carousel, meeting pages and the sitemap pick it up automatically.

## Brand

<img src="public/brand/banner.png" alt="Next Rate Decision banner" width="600">

`public/brand/logo.svg` is the source of the logo. After changing it, run `npm run brand` to regenerate:

| File | Use |
| --- | --- |
| `app/icon.svg`, `app/favicon.ico` | Browser tab |
| `app/apple-icon.png` | iOS home screen |
| `public/icon-192.png`, `public/icon-512.png` | Web app manifest (Android) |
| `public/brand/avatar.png` | Social profile picture, 400×400 |
| `public/brand/banner.png` | Social header, 1500×500 |

The header logo (`components/logo.tsx`) draws the same shapes inline, with a faint outline in dark mode so the tile's edge stays visible.

---

<div align="center">
<sub>Market data from <a href="https://polymarket.com">Polymarket</a> · Meeting dates from the <a href="https://www.federalreserve.gov">Federal Reserve</a>, the <a href="https://www.bankofengland.co.uk">Bank of England</a>, the <a href="https://www.ecb.europa.eu">ECB</a>, the <a href="https://www.boj.or.jp/en/">Bank of Japan</a>, the <a href="https://www.rba.gov.au">RBA</a> and the <a href="https://www.bankofcanada.ca">Bank of Canada</a> · Not financial advice.</sub>
</div>
