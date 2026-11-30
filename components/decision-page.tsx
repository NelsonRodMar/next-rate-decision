import type { Metadata } from "next";
import Link from "next/link";
import { Accuracy } from "@/components/accuracy";
import { AddToCalendar } from "@/components/add-to-calendar";
import { AutoRefresh } from "@/components/auto-refresh";
import { Countdown } from "@/components/countdown";
import { DegenButton } from "@/components/degen";
import { DecisionsStrip } from "@/components/decisions-strip";
import { Flag } from "@/components/flag";
import { Logo } from "@/components/logo";
import { MeetingDates } from "@/components/meeting-dates";
import { ShareButton } from "@/components/share-button";
import { TrackRecordProvider } from "@/components/track-record";
import { getAccuracy } from "@/lib/accuracy";
import { track } from "@/lib/analytics";
import { announcementTime, BANKS, meetingName, subject, type Bank, type BankId } from "@/lib/banks";
import { officialCalendar } from "@/lib/calendars";
import { decisionIsOut, degenPosition } from "@/lib/degen";
import { lastDecision, meetingDates, type LastDecision } from "@/lib/meeting-dates";
import { meetingPath } from "@/lib/meeting-path";
import { resultSummary } from "@/lib/meetings";
import { chance } from "@/lib/odds";
import { getNextDecision, type Decision } from "@/lib/polymarket";
import { getPolicyRate, type PolicyRate } from "@/lib/rates";
import { reminderLinks } from "@/lib/reminder";
import { shareLinks } from "@/lib/share";
import { SITE_NAME, SITE_URL, X_HANDLE, X_URL } from "@/lib/site";
import { CARD, THEMES } from "@/lib/theme";
import { MONTHS } from "@/lib/time";

// "Announced Wednesday, October 28 at 2:00 PM ET", or for banks with no fixed time
// "Expected Friday, October 30, around 12:00 PM Tokyo time".
const formatAnnouncement = (bank: Bank, iso: string) => {
  const date = new Date(iso);
  const day = date.toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    timeZone: bank.timeZone,
  });
  const time = date.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    timeZone: bank.timeZone,
  });
  return bank.announcement.approximate
    ? `Expected ${day}, around ${time} ${bank.timeZoneLabel}`
    : `Announced ${day} at ${time} ${bank.timeZoneLabel}`;
};

const formatDay = (bank: Bank, iso: string) =>
  new Date(iso).toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
    timeZone: bank.timeZone,
  });

export const pageTitle = (bank: Bank) => `Next ${bank.shortName} Rate Decision`;
export const pageUrl = (bank: Bank) =>
  bank.path === "/" ? SITE_URL : `${SITE_URL}${bank.path}`;

export const WEBSITE = { "@type": "WebSite", name: SITE_NAME, url: SITE_URL, sameAs: [X_URL] };

export const faqJsonLd = (faq: { q: string; a: string }[]) => ({
  "@type": "FAQPage",
  mainEntity: faq.map(({ q, a }) => ({
    "@type": "Question",
    name: q,
    acceptedAnswer: { "@type": "Answer", text: a },
  })),
});

// Structured data for search engines, escaped so text can't close the script tag.
export function JsonLd({ graph }: { graph: object[] }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify({ "@context": "https://schema.org", "@graph": graph }).replace(
          /</g,
          "\\u003c",
        ),
      }}
    />
  );
}

// "2026-10-27" → "October 27, 2026".
const formatIsoDay = (day: string) => {
  const [year, month, date] = day.split("-").map(Number);
  return `${MONTHS[month - 1]} ${date}, ${year}`;
};

// "The Federal Reserve's target range for the federal funds rate is 3.75% to 4.00%, as of
// October 27, 2026."
const currentRate = (bank: Bank, rate: PolicyRate) => {
  const whose = `${subject(bank)}'s ${bank.rateName}`;
  if (rate.since) return `${whose} has been ${rate.value} since ${formatIsoDay(rate.since)}.`;
  return `${whose} is ${rate.value}${rate.asOf ? `, as of ${formatIsoDay(rate.asOf)}` : ""}.`;
};

// "The Reserve Bank of Australia raised interest rates by 25 basis points at its
// November 2-3, 2026 meeting. Its decisions in 2026 so far: 5 hikes and 2 holds."
const lastAnswer = (bank: Bank, { meeting, year, yearOver, tally }: LastDecision) =>
  `${subject(bank)} ${resultSummary(meeting)} at its ${meeting.meetingLongLabel} meeting.${tally ? ` Its decisions in ${year}${yearOver ? "" : " so far"}: ${tally}.` : ""}`;

// The FAQ under every page of a bank: its next decision with the market's odds, its
// current rate, its last decision (bank pages only) and its next meeting, then
// bank-specific questions. Without the rate (its source unreachable) or a settled last
// decision, that question is left out.
export function bankFaq(
  bank: Bank,
  d: Decision,
  rate: PolicyRate | null,
  last: LastDecision | null = null,
) {
  const asOf = new Date(d.updatedAt).toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
    timeZone: bank.timeZone,
  });
  return [
    {
      q: `What is the next ${bank.shortName} rate decision?`,
      a: `${subject(bank)} is expected to ${d.implied.summary} at its ${d.meetingLabel} meeting. Polymarket traders give this ${chance(d.implied.probability)} chance, as of ${asOf}.`,
    },
    ...(rate
      ? [{ q: `What is the current ${bank.shortName} interest rate?`, a: currentRate(bank, rate) }]
      : []),
    ...(last ? [{ q: `What was the last ${bank.shortName} rate decision?`, a: lastAnswer(bank, last) }] : []),
    {
      q: `When is the next ${meetingName(bank)} meeting?`,
      a: `The next ${bank.meetingPhrase} is ${d.meetingLabel}. The interest rate decision is ${bank.announcement.approximate ? "usually " : ""}announced ${announcementTime(bank)} on ${formatDay(bank, d.announcementDate)}${bank.announcement.approximate ? `, when the meeting ends (${bank.article} ${bank.name} sets no fixed time)` : ""}, ${bank.alongside}.`,
    },
    ...(bank.faq ?? []),
  ];
}

// On a meeting's own page (meeting: "2026-10") while it's the next one, the page and
// its share image are the bank's; search engines are pointed to the bank's page.
export async function decisionMetadata(bankId: BankId, meeting?: string): Promise<Metadata> {
  const bank = BANKS[bankId];
  const d = await getNextDecision(bankId);
  // With the year, as people search for it ("rba rate decision november 2026").
  const day = new Date(d.announcementDate).toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
    timeZone: bank.timeZone,
  });
  // The question, not the answer: the forecast is what the page is for.
  const title = `${pageTitle(bank)}, ${day}: Cut, Hold or Hike?`;
  const description = `See the expected decision live for the ${d.meetingLabel} ${bank.committee} meeting, the current ${bank.rateShortName} and how often we got it right in the past.`;
  return {
    title: { absolute: title },
    description,
    keywords: bank.keywords,
    alternates: { canonical: bank.path },
    openGraph: {
      type: "website",
      url: meeting ? meetingPath(bank, meeting) : bank.path,
      siteName: SITE_NAME,
      title,
      description,
    },
    twitter: {
      card: "summary_large_image",
      site: `@${X_HANDLE}`,
      title,
      description,
    },
  };
}

export async function DecisionPage({ bankId, meeting }: { bankId: BankId; meeting?: string }) {
  const bank = BANKS[bankId];
  const [d, accuracy, rate, calendar] = await Promise.all([
    getNextDecision(bankId),
    // The accuracy section is a nice-to-have: hide it rather than fail the page.
    getAccuracy(bankId).catch(() => null),
    getPolicyRate(bankId),
    officialCalendar(bank),
  ]);
  const theme = THEMES[d.implied.direction];

  // Now, as of the forecast: the page is rebuilt with it, every few minutes.
  const now = new Date(d.checkedAt ?? d.updatedAt);
  const decided = accuracy?.map((m) => m.meeting) ?? [];
  const faq = bankFaq(bank, d, rate, lastDecision(bank, calendar, decided, now));
  const dates = meetingDates(bank, calendar, decisionIsOut(d) ? null : d.announcementDate, now);
  const degen = degenPosition(d);

  return (
    <div className="relative flex flex-1 flex-col overflow-hidden">
      <AutoRefresh />
      <JsonLd
        graph={[
          {
            "@type": "WebPage",
            "@id": `${pageUrl(bank)}#webpage`,
            url: pageUrl(bank),
            name: pageTitle(bank),
            description: `Expected outcome of the ${d.meetingLabel} ${bank.committee} meeting: ${d.implied.label}.`,
            dateModified: d.updatedAt,
            isPartOf: WEBSITE,
          },
          faqJsonLd(faq),
        ]}
      />

      <SiteHeader bankId={bankId} home={bank.path === "/" && !meeting} />

      <TrackRecordProvider meetings={accuracy ?? []}>
        <main className="flex flex-1 flex-col">
          <section className="relative flex min-h-[calc(100svh-7.75rem)] sm:min-h-[calc(100svh-4.5rem)] flex-col items-center justify-center gap-8 px-4 pb-16 pt-8 text-center">
            {/* Soft background glow tinted by the expected decision */}
            <div
              aria-hidden
              className={`pointer-events-none absolute left-1/2 top-1/2 -z-10 h-[24rem] w-[24rem] -translate-x-1/2 -translate-y-1/2 rounded-full blur-3xl sm:h-[36rem] sm:w-[36rem] ${theme.glow}`}
            />
            <span
              className={`animate-fade-up rounded-full px-4 py-1.5 text-sm font-medium ${theme.badge}`}
            >
              {bank.committee} meeting · {d.meetingLabel}
            </span>

            <div className="flex flex-col items-center gap-4">
              <h1 className="flex animate-fade-up items-center gap-2.5 text-sm font-medium uppercase tracking-[0.25em] text-muted [animation-delay:80ms]">
                <Flag code={bank.flag} />
                {pageTitle(bank)}
              </h1>
              {/* The height of the largest label, so a longer outcome in a smaller size
                  ("Hike 25 bps") doesn't move everything around it. */}
              <div className="flex h-20 animate-fade-up items-center gap-4 [animation-delay:160ms] sm:h-34 sm:gap-6">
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
                  className={`whitespace-nowrap bg-gradient-to-br bg-clip-text pb-2 font-bold tracking-tight text-transparent ${
                    // "Hold" fits at full size; "Hike 25 bps" needs room on phones.
                    d.implied.label.length > 4
                      ? "text-5xl sm:text-7xl lg:text-9xl"
                      : "text-7xl sm:text-9xl"
                  } ${theme.text}`}
                >
                  {d.implied.label}
                </p>
              </div>
              <p className="animate-fade-up text-lg text-zinc-600 [animation-delay:240ms] sm:text-xl dark:text-zinc-300">
                {theme.headline}
              </p>
              {d.stale && (
                <p role="status" className="max-w-md text-sm text-amber-700 dark:text-amber-400">
                  Polymarket isn&apos;t responding right now.{" "}
                  {decisionIsOut(d)
                    ? "This meeting's decision is out: this was our last forecast before it, on "
                    : "This is the last forecast we got, on "}
                  {new Date(d.updatedAt).toLocaleDateString("en-US", {
                    month: "long",
                    day: "numeric",
                    timeZone: bank.timeZone,
                  })}
                  .
                </p>
              )}
            </div>

            <div className="relative z-10 flex w-full animate-fade-up flex-col items-center gap-3 [animation-delay:320ms]">
              <Countdown
                target={d.announcementDate}
                approximate={bank.announcement.approximate}
              />
              {/* Two lines tall on phones, where longer time zones ("Frankfurt time")
                  wrap, so every bank's page lines up the same. */}
              <p className="flex min-h-10 items-center text-sm text-muted sm:min-h-0">
                {formatAnnouncement(bank, d.announcementDate)}
              </p>
              {degen && (
                <DegenButton bank={bankId} bankName={bank.shortName} position={degen} url={d.url} />
              )}
              <div className="flex flex-wrap items-center justify-center gap-2">
                <AddToCalendar bank={bankId} links={reminderLinks(bank, d)} />
                <ShareButton bank={bankId} share={shareLinks(bank, d)} />
              </div>
            </div>

            <a
              href="#learn-more"
              className="mt-4 flex animate-fade-up flex-col items-center gap-1 text-sm text-muted transition [animation-delay:400ms] hover:text-foreground"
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
            className="mx-auto flex w-full max-w-2xl scroll-mt-8 flex-col gap-4 px-4 pb-16"
          >
            {accuracy && <Accuracy bank={bankId} bankName={bank.shortName} />}
            <MeetingDates bank={bank} years={dates} direction={d.implied.direction} />
            <Faq items={faq} />
          </section>
        </main>
      </TrackRecordProvider>

      <SiteFooter
        bankId={bankId}
        url={d.url}
        live
        note={degen ? "* Past results don't predict future ones." : undefined}
      />
    </div>
  );
}

export function Faq({ items }: { items: { q: string; a: string }[] }) {
  return items.map(({ q, a }) => (
    <article key={q} className={`${CARD} gap-2`}>
      <h2 className="text-base font-semibold tracking-tight">{q}</h2>
      <p className="text-sm leading-6 text-muted">{a}</p>
    </article>
  ));
}

// The logo and the other banks' next decisions; home marks the logo as the current page.
export function SiteHeader({ bankId, home }: { bankId: BankId; home: boolean }) {
  // Phones put the strip on its own row under the logo; larger screens beside it.
  return (
    <header className="mx-auto flex w-full max-w-5xl flex-col px-4 pt-5 sm:flex-row sm:items-center sm:gap-6 sm:px-6 sm:py-5">
      <Link
        href="/"
        aria-current={home ? "page" : undefined}
        className="mb-5 flex shrink-0 items-center gap-2 self-center whitespace-nowrap rounded-lg font-semibold tracking-tight transition hover:opacity-80 sm:mb-0 sm:self-auto"
      >
        <Logo className="h-8 w-8" />
        {SITE_NAME}
      </Link>
      <DecisionsStrip current={bankId} />
    </header>
  );
}

// The market behind the page (live, or settled for a decided meeting) and site links.
export function SiteFooter({
  bankId,
  url,
  live = false,
  note,
}: {
  bankId: BankId;
  url: string;
  live?: boolean;
  note?: string; // a footnote to what the page says
}) {
  return (
    <footer className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-center gap-x-2 gap-y-2 border-t border-black/5 px-4 py-4 text-xs text-muted min-[375px]:gap-x-4 sm:px-6 md:flex-nowrap md:justify-between dark:border-white/10">
      {/* Our referral link, so "sponsored", as Google asks of affiliate links. No
          "noreferrer": the browser then tells Polymarket the click came from this site (its
          domain only, never the page), which is how Dub tells real clicks from crawlers. */}
      <a
        href={url}
        {...track("polymarket_clicked", { bank: bankId, from: "footer" })}
        target="_blank"
        rel="sponsored noopener"
        className="flex items-center gap-2 rounded-full border border-black/5 bg-white/70 px-3 py-1.5 text-xs font-medium text-zinc-600 shadow-sm backdrop-blur transition hover:text-foreground dark:border-white/10 dark:bg-white/5 dark:text-zinc-300"
      >
        {live ? (
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
          </span>
        ) : (
          <span className="h-2 w-2 rounded-full bg-zinc-400" />
        )}
        {live ? "Live from Polymarket" : "Settled on Polymarket"}
      </a>
      {/* Up to tablets, these join the link above on one row, with the note on a second one.
          On larger screens, the note goes under them. */}
      <div className="contents md:flex md:flex-col md:items-end md:gap-1">
        <div className="contents md:flex md:items-center md:gap-x-4">
          <a
            href={X_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1.5 transition hover:text-foreground"
          >
            <svg viewBox="0 0 24 24" fill="currentColor" className="h-3.5 w-3.5" aria-hidden>
              <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
            </svg>
            Follow us on X
          </a>
          <Link href="/privacy" className="transition hover:text-foreground">
            Privacy
          </Link>
        </div>
        <p className="w-full text-center text-[11px] opacity-80 md:w-auto md:text-right">
          {note} Not financial advice.
        </p>
      </div>
    </footer>
  );
}
