# Next Rate Decision

What the market expects from the next US Federal Reserve (FOMC) interest rate decision, live from [Polymarket](https://polymarket.com).

- **Live outcome**: the most likely decision (cut, hold or hike) and its probability, refreshed every minute.
- **Countdown** to the 2:00 p.m. ET announcement on the last day of the meeting.
- **Moves on by itself**: once a meeting's markets resolve, the site switches to the next scheduled meeting. Open tabs pick up the change without a reload.
- **Track record**: how often the favorite outcome matched the actual decision over past meetings.
- SEO metadata, JSON-LD, a generated Open Graph image, `robots.txt` and `sitemap.xml`.

No API keys or database needed: all data comes from Polymarket's public Gamma and CLOB APIs.

## Deploy on Vercel

1. Push this repository to GitHub, GitLab or Bitbucket.
2. In Vercel, click **Add New… → Project** and import the repository. The Next.js preset is detected automatically; keep the default build settings.
3. *(Optional)* Once you attach a custom domain, set `NEXT_PUBLIC_SITE_URL` (for example `https://nextratedecision.com`) under **Settings → Environment Variables** and redeploy. Without it, the site uses the project's `*.vercel.app` production domain for canonical links, Open Graph tags and the sitemap.
4. Deploy.

The page is served statically and regenerated in the background at most once a minute, so Polymarket is queried about once a minute no matter how much traffic the site gets. The accuracy section is cached for a day.

## Environment variables

| Name | Required | Description |
| --- | --- | --- |
| `NEXT_PUBLIC_SITE_URL` | No | Public URL of the site. Defaults to `https://$VERCEL_PROJECT_PRODUCTION_URL` on Vercel and `http://localhost:3000` locally. |

## Local development

Requires Node.js 20.9 or later.

```bash
npm install
cp .env.example .env   # optional
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

Other scripts:

```bash
npm run build   # production build
npm run start   # serve the production build
npm run lint    # ESLint
```

## Project structure

| Path | What it does |
| --- | --- |
| `lib/polymarket.ts` | Finds the next unresolved FOMC event and computes the expected outcome and announcement time (America/New_York) |
| `lib/accuracy.ts` | Scores past meetings: did the favorite one day, one week and one month before match the decision? |
| `app/page.tsx` | The page, metadata and JSON-LD |
| `app/opengraph-image.tsx` | Social share image |
| `components/` | Countdown, accuracy section and the client auto-refresh |

## Logo and brand assets

`public/brand/logo.svg` is the source of the logo. After changing it, run `npm run brand` to regenerate:

| File | Use |
| --- | --- |
| `app/icon.svg`, `app/favicon.ico` | Browser tab icon |
| `app/apple-icon.png` | iOS home screen |
| `public/icon-192.png`, `public/icon-512.png` | Web app manifest (Android, installable app) |
| `public/brand/avatar.png` | Social profile picture (400×400) |
| `public/brand/banner.png` | Social header image (1500×500) |

The header logo (`components/logo.tsx`) and the Open Graph image draw the same shapes inline.

Built with Next.js 16, React 19 and Tailwind CSS 4.

*Not financial advice.*
