import type { Metadata } from "next";
import { Countdown } from "@/components/countdown";
import { getNextFedDecision, type Direction } from "@/lib/polymarket";
import { SITE_NAME, SITE_URL } from "@/lib/site";

const THEMES: Record<
  Direction,
  { text: string; glow: string; badge: string; headline: string; icon: string }
> = {
  cut: {
    text: "from-emerald-500 to-teal-600 dark:from-emerald-300 dark:to-teal-400",
    glow: "bg-emerald-300/40 dark:bg-emerald-500/20",
    badge: "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300",
    headline: "Rates are expected to go down",
    icon: "M12 5v14m0 0-6-6m6 6 6-6",
  },
  hold: {
    text: "from-sky-500 to-indigo-600 dark:from-sky-300 dark:to-indigo-400",
    glow: "bg-sky-300/40 dark:bg-sky-500/20",
    badge: "bg-sky-100 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300",
    headline: "Rates are expected to stay the same",
    icon: "M5 9h14M5 15h14",
  },
  hike: {
    text: "from-rose-500 to-orange-500 dark:from-rose-300 dark:to-orange-300",
    glow: "bg-rose-300/40 dark:bg-rose-500/20",
    badge: "bg-rose-100 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300",
    headline: "Rates are expected to go up",
    icon: "M12 19V5m0 0-6 6m6-6 6 6",
  },
};

const formatAnnouncement = (iso: string) =>
  new Date(iso).toLocaleString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "America/New_York",
  });

const formatDay = (iso: string) =>
  new Date(iso).toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
    timeZone: "America/New_York",
  });

export async function generateMetadata(): Promise<Metadata> {
  const d = await getNextFedDecision();
  const title = `Next Fed Rate Decision: ${d.implied.label} (${d.meetingLabel} FOMC)`;
  const description = `Markets expect the Federal Reserve to ${d.implied.summary} at the ${d.meetingLabel} FOMC meeting (${Math.round(d.implied.probability * 100)}% implied probability on Polymarket). Updated every minute.`;
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: "/" },
    openGraph: {
      type: "website",
      url: "/",
      siteName: SITE_NAME,
      title,
      description,
    },
    twitter: { card: "summary_large_image", title, description },
  };
}

export default async function Home() {
  const d = await getNextFedDecision();
  const theme = THEMES[d.implied.direction];

  const faq = [
    {
      q: "What is the next Fed rate decision?",
      a: `Prediction markets expect the Federal Reserve to ${d.implied.summary} at its ${d.meetingLabel} meeting. This is the most likely outcome priced on Polymarket's Fed decision market.`,
    },
    {
      q: "When is the next FOMC meeting?",
      a: `The next Federal Open Market Committee (FOMC) meeting is ${d.meetingLabel}. The interest rate decision is announced at 2:00 p.m. ET on ${formatDay(d.announcementDate)}, followed by the Fed Chair's press conference.`,
    },
    {
      q: "How is the expected Fed decision calculated?",
      a: "Polymarket runs a market for each possible outcome of the meeting: a 50+ bps cut, a 25 bps cut, no change, a 25 bps hike or a 50+ bps hike. Traders buy and sell shares in each outcome, and the outcome with the highest price is the decision the market considers most likely. This page refreshes the data every minute.",
    },
  ];

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        "@id": `${SITE_URL}/#webpage`,
        url: SITE_URL,
        name: "Next Fed Rate Decision",
        description: `Market-implied outcome of the ${d.meetingLabel} FOMC meeting: ${d.implied.label}.`,
        dateModified: d.updatedAt,
        isPartOf: { "@type": "WebSite", name: SITE_NAME, url: SITE_URL },
      },
      {
        "@type": "FAQPage",
        mainEntity: faq.map(({ q, a }) => ({
          "@type": "Question",
          name: q,
          acceptedAnswer: { "@type": "Answer", text: a },
        })),
      },
    ],
  };

  return (
    <div className="relative flex flex-1 flex-col overflow-hidden">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
        }}
      />

      <header className="mx-auto flex w-full max-w-5xl items-center justify-between px-4 py-5 sm:px-6">
        <span className="flex items-center gap-2 font-semibold tracking-tight">
          <span className="grid h-8 w-8 place-items-center rounded-xl bg-foreground text-sm text-background">
            %
          </span>
          {SITE_NAME}
        </span>
        <a
          href={d.url}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-2 rounded-full border border-black/5 bg-white/70 px-3 py-1.5 text-xs font-medium text-zinc-600 shadow-sm backdrop-blur transition hover:text-foreground dark:border-white/10 dark:bg-white/5 dark:text-zinc-300"
        >
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
          </span>
          Live from Polymarket
        </a>
      </header>

      <main className="flex flex-1 flex-col">
        <section className="relative flex min-h-[calc(100svh-4.5rem)] flex-col items-center justify-center gap-8 px-4 pb-16 text-center">
          {/* Soft background glow tinted by the expected decision */}
          <div
            aria-hidden
            className={`pointer-events-none absolute left-1/2 top-1/2 -z-10 h-[24rem] w-[24rem] -translate-x-1/2 -translate-y-1/2 rounded-full blur-3xl sm:h-[36rem] sm:w-[36rem] ${theme.glow}`}
          />
          <span
            className={`animate-fade-up rounded-full px-4 py-1.5 text-sm font-medium ${theme.badge}`}
          >
            FOMC meeting · {d.meetingLabel}
          </span>

          <div className="flex flex-col items-center gap-4">
            <h1 className="animate-fade-up text-sm font-medium uppercase tracking-[0.25em] text-zinc-500 [animation-delay:80ms]">
              Next Fed Rate Decision
            </h1>
            <div className="flex animate-fade-up items-center gap-4 [animation-delay:160ms] sm:gap-6">
              <span
                aria-hidden
                className={`grid h-14 w-14 shrink-0 animate-float place-items-center rounded-2xl bg-gradient-to-br text-white shadow-lg sm:h-20 sm:w-20 sm:rounded-3xl ${theme.text}`}
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2.5}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="h-7 w-7 sm:h-10 sm:w-10"
                >
                  <path d={theme.icon} />
                </svg>
              </span>
              <p
                className={`bg-gradient-to-br bg-clip-text pb-2 text-7xl font-bold tracking-tight text-transparent sm:text-9xl ${theme.text}`}
              >
                {d.implied.label}
              </p>
            </div>
            <p className="animate-fade-up text-lg text-zinc-600 [animation-delay:240ms] sm:text-xl dark:text-zinc-300">
              {theme.headline}
            </p>
          </div>

          <div className="flex animate-fade-up flex-col items-center gap-3 [animation-delay:320ms]">
            <Countdown target={d.announcementDate} />
            <p className="text-sm text-zinc-500">
              Announced {formatAnnouncement(d.announcementDate)} ET
            </p>
          </div>

          <a
            href="#learn-more"
            className="mt-4 flex animate-fade-up flex-col items-center gap-1 text-sm text-zinc-500 transition [animation-delay:400ms] hover:text-foreground"
          >
            Learn more
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
              className="h-4 w-4 animate-bounce"
              aria-hidden
            >
              <path d="m6 9 6 6 6-6" />
            </svg>
          </a>
        </section>

        <section
          id="learn-more"
          className="mx-auto grid w-full max-w-5xl scroll-mt-8 gap-4 px-4 pb-16 sm:px-6 md:grid-cols-3"
        >
          {faq.map(({ q, a }) => (
            <article
              key={q}
              className="flex flex-col gap-3 rounded-3xl border border-black/5 bg-white/70 p-6 shadow-sm backdrop-blur dark:border-white/10 dark:bg-white/5"
            >
              <h2 className="text-lg font-semibold tracking-tight">{q}</h2>
              <p className="leading-7 text-zinc-600 dark:text-zinc-400">{a}</p>
            </article>
          ))}
        </section>
      </main>

      <footer className="mx-auto flex w-full max-w-5xl flex-col gap-1 border-t border-black/5 px-4 py-8 text-xs text-zinc-500 sm:flex-row sm:justify-between sm:px-6 dark:border-white/10">
        <p>
          Data from{" "}
          <a
            href={d.url}
            target="_blank"
            rel="noopener noreferrer"
            className="underline underline-offset-2 hover:text-foreground"
          >
            Polymarket
          </a>
          , updated{" "}
          <time dateTime={d.updatedAt}>
            {new Date(d.updatedAt).toLocaleString("en-US", {
              dateStyle: "medium",
              timeStyle: "short",
              timeZone: "UTC",
            })}{" "}
            UTC
          </time>
          .
        </p>
        <p>Not financial advice.</p>
      </footer>
    </div>
  );
}
