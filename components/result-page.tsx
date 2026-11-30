import type { Metadata } from "next";
import Link from "next/link";
import { Accuracy } from "@/components/accuracy";
import { TrackRecordProvider } from "@/components/track-record";
import {
  bankFaq,
  Faq,
  faqJsonLd,
  JsonLd,
  pageTitle as bankPageTitle,
  pageUrl,
  SiteFooter,
  SiteHeader,
  WEBSITE,
} from "@/components/decision-page";
import { Flag } from "@/components/flag";
import { ShareButton } from "@/components/share-button";
import { getAccuracy, HORIZONS, type Meeting, type Odds } from "@/lib/accuracy";
import { track } from "@/lib/analytics";
import { BANKS, subject, type BankId } from "@/lib/banks";
import { meetingPath, meetingUrl, monthLabel } from "@/lib/meeting-path";
import { oddsStory, resultSummary } from "@/lib/meetings";
import { decisionIsOut } from "@/lib/degen";
import { getNextDecision, type Decision, type Direction } from "@/lib/polymarket";
import { getPolicyRate } from "@/lib/rates";
import { resultShareLinks } from "@/lib/share";
import { SITE_NAME, X_HANDLE } from "@/lib/site";
import { CARD, THEMES } from "@/lib/theme";

type Forecast = { label: string; direction: Direction } | null;

const HEADLINES: Record<Direction, string> = {
  cut: "Rates went down",
  hold: "Rates stayed the same",
  hike: "Rates went up",
};

// On to the bank's page and its live forecast, from a past meeting: nothing else on these
// pages leads there, as the strip at the top lists only the other banks. The same pill as
// Share, with a red "Live" sign, as on TV.
function NextDecisionLink({
  bankId,
  from,
  next,
}: {
  bankId: BankId;
  from: "result" | "pending";
  next: Decision | null;
}) {
  const bank = BANKS[bankId];
  // "Dec 17", while the decision is still to come.
  const when = next && !decisionIsOut(next) ? next.meetingShortLabel.replace(/, \d{4}$/, "") : null;
  return (
    <Link
      href={bank.path}
      {...track("next_decision_clicked", { bank: bankId, from })}
      className="flex items-center gap-2.5 rounded-full border border-black/5 bg-white/70 py-1.5 pl-1.5 pr-4 text-sm font-medium text-zinc-600 shadow-sm backdrop-blur transition hover:text-foreground dark:border-white/10 dark:bg-white/5 dark:text-zinc-300"
    >
      <span className="flex items-center gap-1.5 rounded-full bg-red-600 px-2.5 py-1 text-xs font-bold uppercase tracking-wide text-white shadow-md shadow-red-600/40">
        <span className="relative flex h-1.5 w-1.5">
          <span className="absolute inline-flex h-full w-full rounded-full bg-white opacity-75 motion-safe:animate-ping" />
          <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-white" />
        </span>
        Live
      </span>
      <span className="whitespace-nowrap">
        Next {bank.shortName} decision{when && ` · ${when}`}
      </span>
      <span aria-hidden>→</span>
    </Link>
  );
}

// Full month names, as people search: "Fed Rate Decision, September 15-16, 2026: Hike 25 bps".
const pageTitle = (bankId: BankId, m: Meeting) =>
  `${BANKS[bankId].shortName} Rate Decision, ${m.meetingLongLabel}: ${m.label}`;

const description = (bankId: BankId, m: Meeting, forecast: Forecast) => {
  const bank = BANKS[bankId];
  return `${subject(bank)} ${resultSummary(m)} at the ${m.meetingLongLabel} ${bank.committee} meeting.${forecast ? ` Our forecast a week before: ${forecast.label}.` : ""}`;
};

export function resultMetadata(
  bankId: BankId,
  key: string,
  m: Meeting,
  forecast: Forecast,
): Metadata {
  const bank = BANKS[bankId];
  const title = pageTitle(bankId, m);
  const about = description(bankId, m, forecast);
  return {
    title: { absolute: title },
    description: about,
    alternates: { canonical: meetingPath(bank, key) },
    openGraph: {
      type: "website",
      url: meetingPath(bank, key),
      siteName: SITE_NAME,
      title,
      description: about,
    },
    twitter: {
      card: "summary_large_image",
      site: `@${X_HANDLE}`,
      title,
      description: about,
    },
  };
}

// A decided meeting: the result, the forecast a week before, how the odds moved, the
// track record and the bank's FAQ, which leads on to its next meeting.
export async function ResultPage({
  bankId,
  meetingKey: key,
  meeting: m,
  forecast,
  odds,
}: {
  bankId: BankId;
  meetingKey: string; // "2026-09"
  meeting: Meeting;
  forecast: Forecast;
  odds: Odds | null;
}) {
  const bank = BANKS[bankId];
  const [accuracy, next, rate] = await Promise.all([
    getAccuracy(bankId).catch(() => null),
    // Without the next meeting, the FAQ keeps its bank-specific answers.
    getNextDecision(bankId).catch(() => null),
    getPolicyRate(bankId),
  ]);
  const faq = next ? bankFaq(bank, next, rate) : (bank.faq ?? []);
  const theme = THEMES[m.direction];
  const correct = forecast?.label === m.label;
  const url = meetingUrl(bank, key);

  return (
    <div className="relative flex flex-1 flex-col overflow-hidden">
      <JsonLd
        graph={[
          {
            "@type": "WebPage",
            "@id": `${url}#webpage`,
            url,
            name: pageTitle(bankId, m),
            description: description(bankId, m, forecast),
            datePublished: m.decidedAt,
            isPartOf: WEBSITE,
            breadcrumb: {
              "@type": "BreadcrumbList",
              itemListElement: [
                { "@type": "ListItem", position: 1, name: bankPageTitle(bank), item: pageUrl(bank) },
                { "@type": "ListItem", position: 2, name: monthLabel(key), item: url },
              ],
            },
          },
          ...(faq.length ? [faqJsonLd(faq)] : []),
        ]}
      />
      <SiteHeader bankId={bankId} home={false} />

      <main className="flex flex-1 flex-col">
        <section className="relative flex min-h-[calc(100svh-7.75rem)] sm:min-h-[calc(100svh-4.5rem)] flex-col items-center justify-center gap-8 px-4 pb-16 pt-8 text-center">
          <div
            aria-hidden
            className={`pointer-events-none absolute left-1/2 top-1/2 -z-10 h-[24rem] w-[24rem] -translate-x-1/2 -translate-y-1/2 rounded-full blur-3xl sm:h-[36rem] sm:w-[36rem] ${theme.glow}`}
          />
          <span
            className={`animate-fade-up rounded-full px-4 py-1.5 text-sm font-medium ${theme.badge}`}
          >
            {bank.committee} meeting · {m.meetingLongLabel}
          </span>

          <div className="flex flex-col items-center gap-4">
            <h1 className="flex animate-fade-up items-center gap-2.5 text-sm font-medium uppercase tracking-[0.25em] text-muted [animation-delay:80ms]">
              <Flag code={bank.flag} />
              {bank.shortName} Rate Decision · {monthLabel(key)}
            </h1>
            <div className="flex h-20 animate-fade-up items-center gap-4 [animation-delay:160ms] sm:h-34 sm:gap-6">
              <span
                aria-hidden
                className={`grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-gradient-to-br text-white shadow-lg sm:h-20 sm:w-20 sm:rounded-3xl ${theme.text}`}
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
                  m.label.length > 4
                    ? "text-5xl sm:text-7xl lg:text-9xl"
                    : "text-7xl sm:text-9xl"
                } ${theme.text}`}
              >
                {m.label}
              </p>
            </div>
            <p className="animate-fade-up text-lg text-zinc-600 [animation-delay:240ms] sm:text-xl dark:text-zinc-300">
              {HEADLINES[m.direction]}
            </p>
          </div>

          <div className="relative z-10 flex animate-fade-up flex-col items-center gap-3 [animation-delay:320ms]">
            {forecast && (
              <p
                className={`flex items-center gap-2 rounded-2xl border px-4 py-2 text-sm font-medium ${
                  correct
                    ? "border-emerald-500/20 bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300"
                    : "border-rose-500/20 bg-rose-50 text-rose-700 dark:bg-rose-500/10 dark:text-rose-300"
                }`}
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2.5}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="h-4 w-4"
                  aria-hidden
                >
                  <path d={correct ? "M20 6 9 17l-5-5" : "M18 6 6 18M6 6l12 12"} />
                </svg>
                {correct
                  ? `We predicted ${forecast.label} 1 week before`
                  : `We predicted ${forecast.label} 1 week before: we missed this one`}
              </p>
            )}
            <div className="flex flex-wrap items-center justify-center gap-2">
              <NextDecisionLink bankId={bankId} from="result" next={next} />
              <ShareButton bank={bankId} share={resultShareLinks(bank, m)} />
            </div>
          </div>
        </section>

        <section className="mx-auto flex w-full max-w-2xl flex-col gap-4 px-4 pb-16">
          {odds && <OddsMoves bankId={bankId} meeting={m} odds={odds} />}
          {accuracy && (
            <TrackRecordProvider meetings={accuracy}>
              <Accuracy bank={bankId} bankName={bank.shortName} current={m.path} />
            </TrackRecordProvider>
          )}
          <Faq items={faq} />
        </section>
      </main>

      <SiteFooter bankId={bankId} url={m.url} />
    </div>
  );
}

const percent = (p: number | null) => (p === null ? "–" : `${Math.round(p * 100)}%`);

// The odds before the decision, in words and at each horizon of the track record.
function OddsMoves({ bankId, meeting: m, odds }: { bankId: BankId; meeting: Meeting; odds: Odds }) {
  const story = oddsStory(BANKS[bankId], odds, m.decidedAt);
  if (story.length === 0) return null;
  return (
    <section aria-labelledby="odds-heading" className={`${CARD} gap-4`}>
      <h2 id="odds-heading" className="text-base font-semibold tracking-tight">
        How the odds moved before the decision
      </h2>
      <p className="text-sm leading-6 text-muted">{story.join(" ")}</p>
      <table className="w-full text-sm tabular-nums">
        <thead>
          <tr className="text-xs text-muted">
            <th scope="col" className="pb-2 text-left font-medium">
              Outcome
            </th>
            {HORIZONS.map(({ label }) => (
              <th key={label} scope="col" className="pb-2 text-right font-medium">
                {label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {odds.outcomes.map(({ label, won, odds: row }) => (
            <tr
              key={label}
              className={`border-t border-black/5 dark:border-white/10 ${won ? "font-semibold text-foreground" : "text-zinc-600 dark:text-zinc-300"}`}
            >
              <th scope="row" className="py-2 text-left font-[inherit]">
                <span className="whitespace-nowrap">{label}</span>
                {won && <span className="ml-2 text-xs font-medium text-muted">Result</span>}
              </th>
              {row.map((p, i) => (
                <td key={HORIZONS[i].label} className="py-2 text-right">
                  {percent(p)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

// Announced, but the market isn't settled yet, so the result isn't known here yet.
export function PendingPage({ bankId, meeting }: { bankId: BankId; meeting: string }) {
  const bank = BANKS[bankId];
  return (
    <div className="relative flex flex-1 flex-col overflow-hidden">
      <SiteHeader bankId={bankId} home={false} />
      <main className="flex flex-1 flex-col items-center justify-center gap-6 px-4 py-24 text-center">
        <h1 className="flex items-center gap-2.5 text-sm font-medium uppercase tracking-[0.25em] text-muted">
          <Flag code={bank.flag} />
          {bank.shortName} Rate Decision · {monthLabel(meeting)}
        </h1>
        <p className={`${CARD} max-w-md text-zinc-600 dark:text-zinc-300`}>
          The decision is out. The result will appear here once Polymarket settles the market,
          usually within a few hours.
        </p>
        <NextDecisionLink bankId={bankId} from="pending" next={null} />
      </main>
    </div>
  );
}
