<div align="center">

<img src="public/brand/logo.svg" alt="Next Rate Decision logo" width="96" height="96">

# Next Rate Decision

**See where interest rates are heading at the next central bank meetings, live.**

[Website](https://www.nextratedecision.com) · [Follow on X](https://x.com/NxtRateDecision)

![Next.js 16](https://img.shields.io/badge/Next.js-16-000000?logo=nextdotjs&logoColor=white)
![React 19](https://img.shields.io/badge/React-19-149eca?logo=react&logoColor=white)
![Tailwind CSS 4](https://img.shields.io/badge/Tailwind_CSS-4-38bdf8?logo=tailwindcss&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178c6?logo=typescript&logoColor=white)

<br>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/screenshot-dark.png">
  <img src="docs/screenshot-light.png" alt="Next Rate Decision showing Hold for the October 27-28, 2026 FOMC meeting, with a countdown to the announcement" width="820">
</picture>

</div>

## Features

- **Several central banks.** The US Federal Reserve on the home page, the Bank of England at `/boe`, the European Central Bank at `/ecb`, the Bank of Japan at `/boj`, the Reserve Bank of Australia at `/rba` and the Bank of Canada at `/boc`. A never-ending carousel under the header slides through every bank's next decision in date order and links to each page.
- **The expected decision at a glance.** Cut, hold or hike, with its probability, from live Polymarket prices refreshed every minute.
- **Countdown to the announcement.** In each bank's own time zone (2:00 p.m. ET for the Fed, 12:00 p.m. UK time for the Bank of England, 2:15 p.m. Frankfurt time for the ECB, 2:30 p.m. Sydney time for the RBA, 9:45 a.m. ET for the Bank of Canada), correct across daylight saving time. The Bank of Japan sets no fixed time, so its page shows the usual time (around noon Tokyo time) as an estimate.
- **Official meeting dates.** Meetings are labeled the way each bank's calendar lists them: the [FOMC calendar](https://www.federalreserve.gov/monetarypolicy/fomccalendars.htm) (*October 27-28, 2026*), the [MPC dates](https://www.bankofengland.co.uk/monetary-policy/upcoming-mpc-dates) (*November 5, 2026*), the ECB's [meeting calendar](https://www.ecb.europa.eu/press/calendars/mgcgc/html/index.en.html) and [meeting accounts](https://www.ecb.europa.eu/press/accounts/html/index.en.html) (*October 28-29, 2026*), the Bank of Japan's [MPM schedule](https://www.boj.or.jp/en/mopo/mpmsche_minu/index.htm) (*October 29-30, 2026*) the RBA's [board meeting schedules](https://www.rba.gov.au/schedules-events/board-meeting-schedules.html) (*November 2-3, 2026*) and the Bank of Canada's [announcement schedule](https://www.bankofcanada.ca/core-functions/monetary-policy/key-interest-rate/) (*October 28, 2026*).
- **Runs itself.** Once a meeting's market resolves, the site moves to the next one. Open tabs update without a reload.
- **Track record.** How often the favorite outcome matched the bank's decision one month, one week and one day before, over the last 15 meetings. Each past decision links to its market.
- **Light and dark.** Follows the visitor's system setting.
- **Built to be shared.** A live Open Graph image, JSON-LD, `sitemap.xml`, `robots.txt`, favicons and an installable web app manifest.

## Roadmap

Each central bank has its own page, official meeting calendar and announcement time:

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
  F --> A["Track record<br/>lib/accuracy.ts"]
  G --> A
  C["Polymarket CLOB API<br/>price history"] --> A
  N --> P["Page, share image,<br/>metadata"]
  A --> P
```

No API keys or database: every source is public. Data is cached on the server, so traffic never multiplies requests to the sources.

| Data | Source | Refreshed |
| --- | --- | --- |
| Expected decision and probability | Polymarket Gamma API | Every minute |
| Meeting dates | Each bank's official calendar | Daily |
| Track record | Polymarket Gamma and CLOB APIs | Daily |

If a bank's site is unreachable, dates fall back to the decision day; if the track record can't be computed, that section is hidden rather than breaking the page.

## Deploy on Vercel

1. In Vercel, click **Add New… → Project** and import this repository. The Next.js preset is detected automatically; keep the default build settings.
2. *(Optional)* Once a custom domain is attached, set `NEXT_PUBLIC_SITE_URL` (for example `https://www.nextratedecision.com`, without a trailing slash) under **Settings → Environment Variables** and redeploy.
3. Deploy. Production builds come from `main`; every other branch gets a preview URL.

| Variable | Required | Description |
| --- | --- | --- |
| `NEXT_PUBLIC_SITE_URL` | No | Public URL used for canonical links, Open Graph tags and the sitemap. Defaults to `https://$VERCEL_PROJECT_PRODUCTION_URL` on Vercel and `http://localhost:3000` locally. |

## Local development

Requires Node.js 20.9 or later.

```bash
npm install
cp .env.example .env   # optional
npm run dev            # http://localhost:3000
```

| Script | What it does |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` | Production build |
| `npm run start` | Serve the production build |
| `npm run lint` | ESLint |
| `npm run brand` | Regenerate icons and social images from the logo |

## Project structure

| Path | What it does |
| --- | --- |
| `app/page.tsx`, `app/boe/`, `app/ecb/`, `app/boj/`, `app/rba/`, `app/boc/` | One page per bank (the Fed on `/`; `/fed` redirects there) |
| `app/**/opengraph-image.tsx` | Live share image per bank |
| `components/decision-page.tsx` | The page layout, metadata and JSON-LD, shared by every bank |
| `app/manifest.ts`, `app/icon.svg`, `app/favicon.ico`, `app/apple-icon.png` | App manifest and icons |
| `lib/banks.ts` | One entry per central bank: names, committee, time zone, announcement time, Polymarket series, calendar |
| `lib/polymarket.ts` | Finds a bank's next unresolved meeting, its expected outcome and announcement time; builds Polymarket links |
| `lib/calendars/` | Reads meeting dates from each bank's official calendar |
| `lib/accuracy.ts` | Scores the last 15 meetings at each horizon |
| `lib/site.ts` | Site name, URL and X account |
| `lib/theme.ts` | Colors and icons for cut, hold and hike |
| `components/` | Countdown, track record, upcoming-decisions strip, share image, logo and the client auto-refresh |
| `scripts/generate-brand.mjs` | Renders every logo asset |

## Adding a central bank

1. Check that Polymarket lists the bank's decisions as a recurring series with the usual outcomes ("25 bps decrease", "No change", …).
2. Write a reader for the bank's official calendar in `lib/calendars/<id>.ts`, returning its meetings with `calendarMeeting()`.
3. Add the bank to `BANKS` and `BANK_LIST` in `lib/banks.ts`: names, committee, time zone, announcement time (marked `approximate` if the bank sets none), Polymarket series and calendar, plus any bank-specific FAQ.
4. Copy `app/boe/` to `app/<id>/` and change the bank id in both files.

The upcoming-decisions strip and the sitemap pick it up automatically.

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

The header logo (`components/logo.tsx`) draws the same shapes inline so it can adapt to dark mode.

---

<div align="center">
<sub>Market data from <a href="https://polymarket.com">Polymarket</a> · Meeting dates from the <a href="https://www.federalreserve.gov">Federal Reserve</a>, the <a href="https://www.bankofengland.co.uk">Bank of England</a>, the <a href="https://www.ecb.europa.eu">ECB</a>, the <a href="https://www.boj.or.jp/en/">Bank of Japan</a>, the <a href="https://www.rba.gov.au">RBA</a> and the <a href="https://www.bankofcanada.ca">Bank of Canada</a> · Not financial advice.</sub>
</div>
