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

- **The expected decision at a glance.** Cut, hold or hike, with its probability, from live Polymarket prices refreshed every minute.
- **Countdown to the announcement.** 2:00 p.m. Eastern Time on the meeting's last day, correct across daylight saving time.
- **Official Fed dates.** Meetings are labeled the way the Federal Reserve's [FOMC calendar](https://www.federalreserve.gov/monetarypolicy/fomccalendars.htm) lists them, for example *October 27-28, 2026*.
- **Runs itself.** Once a meeting's market resolves, the site moves to the next one. Open tabs update without a reload.
- **Track record.** How often the favorite outcome matched the Fed's decision one month, one week and one day before, over the last 15 meetings. Each past decision links to its market.
- **Light and dark.** Follows the visitor's system setting.
- **Built to be shared.** A live Open Graph image, JSON-LD, `sitemap.xml`, `robots.txt`, favicons and an installable web app manifest.

## Roadmap

The site starts with the US Federal Reserve. Next up are the other major central banks, each with its official meeting calendar and announcement time:

- [x] Federal Reserve (FOMC), United States
- [ ] Bank of England (MPC), United Kingdom
- [ ] European Central Bank, euro area
- [ ] Bank of Japan
- [ ] More to come

## How it works

```mermaid
flowchart LR
  G["Polymarket Gamma API<br/>open and resolved FOMC markets"] --> N["Next meeting<br/>lib/polymarket.ts"]
  F["Federal Reserve<br/>FOMC calendar"] --> N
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
| Meeting dates | Federal Reserve FOMC calendar | Daily |
| Track record | Polymarket Gamma and CLOB APIs | Daily |

If the Fed's site is unreachable, dates fall back to the decision day; if the track record can't be computed, that section is hidden rather than breaking the page.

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
| `app/page.tsx` | The page, its metadata and JSON-LD |
| `app/opengraph-image.tsx` | Live share image |
| `app/manifest.ts`, `app/icon.svg`, `app/favicon.ico`, `app/apple-icon.png` | App manifest and icons |
| `lib/polymarket.ts` | Finds the next unresolved meeting, its expected outcome and announcement time; builds Polymarket links |
| `lib/fed-calendar.ts` | Reads meeting dates from the Fed's FOMC calendar |
| `lib/accuracy.ts` | Scores the last 15 meetings at each horizon |
| `lib/site.ts` | Site name, URL and X account |
| `lib/theme.ts` | Colors and icons for cut, hold and hike |
| `components/` | Countdown, track record, logo and the client auto-refresh |
| `scripts/generate-brand.mjs` | Renders every logo asset |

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
<sub>Market data from <a href="https://polymarket.com">Polymarket</a> · Meeting dates from the <a href="https://www.federalreserve.gov">Federal Reserve</a> · Not financial advice.</sub>
</div>
