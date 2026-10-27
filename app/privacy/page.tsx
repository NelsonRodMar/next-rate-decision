import type { Metadata } from "next";
import Link from "next/link";
import { AnalyticsOptOut } from "@/components/analytics-opt-out";
import { Logo } from "@/components/logo";
import { SITE_NAME } from "@/lib/site";
import { CARD } from "@/lib/theme";

export const metadata: Metadata = {
  title: "Privacy",
  description: `How ${SITE_NAME} measures its audience without cookies, and how to opt out.`,
  alternates: { canonical: "/privacy" },
};

const SECTIONS = [
  {
    q: "No cookies, no banner",
    a: "This site sets no cookies and stores nothing in your browser to measure its audience. That's why there's no consent banner: anonymous audience measurement like this is exempt from consent under the French data protection authority's (CNIL) rules.",
  },
  {
    q: "What we measure",
    a: "Which pages are visited, a few clicks (opening a bank from the carousel, adding a reminder and which calendar, choosing a track-record horizon, links to Polymarket, and on the 404 page the money printer, the song link and the links to each bank), page speed, the referring site, and your country, device and browser type. Visitors are counted with an anonymous identifier that changes every day, so visits can't be linked from one day to the next.",
  },
  {
    q: "What we don't do",
    a: "No session recordings, no personal profiles, no tracking across other sites, no advertising, and no selling or sharing of data. IP addresses are not stored.",
  },
  {
    q: "Where the data goes",
    a: "Statistics are processed by PostHog on servers in the European Union, sent through this site's own domain. They are used only to understand how the site is used and to improve it.",
  },
];

export default function Privacy() {
  return (
    <>
      <header className="mx-auto flex w-full max-w-5xl px-4 py-5 sm:px-6">
        <Link
          href="/"
          className="flex items-center gap-2 rounded-lg font-semibold tracking-tight transition hover:opacity-80"
        >
          <Logo className="h-8 w-8" />
          {SITE_NAME}
        </Link>
      </header>

      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-4 px-4 pb-16 pt-8">
        <h1 className="text-center text-3xl font-semibold tracking-tight">Privacy</h1>
        <p className="text-center text-muted">
          {SITE_NAME} measures its audience without cookies. Here&apos;s what that means.
        </p>
        {SECTIONS.map(({ q, a }) => (
          <section key={q} className={`${CARD} gap-2`}>
            <h2 className="text-base font-semibold tracking-tight">{q}</h2>
            <p className="text-sm leading-6 text-muted">{a}</p>
          </section>
        ))}
        <section className={`${CARD} gap-3`}>
          <h2 className="text-base font-semibold tracking-tight">Opt out</h2>
          <p className="text-sm leading-6 text-muted">
            You can turn analytics off for this browser at any time. It is also off
            automatically if your browser sends Do Not Track or Global Privacy Control.
          </p>
          <AnalyticsOptOut />
        </section>
      </main>
    </>
  );
}
