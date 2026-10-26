import type { Accuracy as AccuracyData, Miss } from "@/lib/accuracy";
import { CARD, THEMES } from "@/lib/theme";

// "Favored Hold 1 month and 1 week before", or "Favored Hold 1 month before, Cut 1 day before".
function describeMisses(misses: Miss[]) {
  const byOutcome = new Map<string, string[]>();
  for (const { predicted, horizon } of misses) {
    byOutcome.set(predicted, [...(byOutcome.get(predicted) ?? []), horizon.replace(/ before$/, "")]);
  }
  const parts = [...byOutcome].map(
    ([outcome, when]) => `${outcome} ${when.join(" and ")} before`,
  );
  return `Favored ${parts.join(", ")}`;
}

// A small marker on decisions where the favorite missed at some horizon.
const MISS_DOT = "rounded-full bg-amber-500 ring-2 ring-white dark:ring-zinc-900";

export function Accuracy({ data, bankName }: { data: AccuracyData; bankName: string }) {
  const { horizons, meetings, misses } = data;
  if (meetings.length === 0) return null;

  const missesByMeeting = Map.groupBy(misses, (m) => m.decidedAt);

  return (
    <section
      aria-labelledby="accuracy-heading"
      className={`${CARD} gap-5`}
    >
      <div className="flex flex-col gap-1">
        <h2 id="accuracy-heading" className="text-base font-semibold tracking-tight">
          How accurate are the information?
        </h2>
        <p className="text-sm text-muted">
          Based on previous data, the accuracy is:
        </p>
      </div>

      <dl className="grid w-full grid-cols-3 gap-2 sm:gap-3">
        {horizons.map(({ label, correct, total }) => (
          <div
            key={label}
            className="flex flex-col items-center gap-0.5 rounded-2xl bg-zinc-50 px-2 py-3 dark:bg-white/5"
          >
            <dt className="order-2 text-xs text-muted">{label}</dt>
            <dd className="order-1 text-3xl font-semibold tracking-tight">
              {total ? Math.round((correct / total) * 100) : 0}%
            </dd>
            <dd className="order-3 text-[11px] text-muted">
              {correct} of {total}
            </dd>
          </div>
        ))}
      </dl>

      <div className="flex w-full flex-col gap-2">
        <p className="text-sm text-muted">
          The {meetings.length} previous decisions were:
        </p>
        <ol className="flex flex-wrap justify-center gap-1.5" aria-label={`Past ${bankName} decisions`}>
          {meetings.map((m) => {
            const missed = missesByMeeting.get(m.decidedAt);
            const missNote = missed && describeMisses(missed);
            return (
              <li key={m.decidedAt} className="group relative">
                <a
                  href={m.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`${m.meetingLabel} meeting: ${m.label}.${missNote ? ` The favorite missed: it ${missNote.replace("Favored", "favored")}.` : ""} View this market on Polymarket`}
                  className={`grid h-7 w-7 place-items-center rounded-lg bg-gradient-to-br text-white outline-none ring-offset-2 ring-offset-background transition hover:scale-110 focus-visible:ring-2 focus-visible:ring-zinc-400 ${THEMES[m.direction].text}`}
                >
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={3}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="h-3.5 w-3.5"
                    aria-hidden
                  >
                    <path d={THEMES[m.direction].icon} />
                  </svg>
                </a>
                {missed && (
                  <span aria-hidden className={`pointer-events-none absolute -right-0.5 -top-0.5 h-2 w-2 ${MISS_DOT}`} />
                )}
                <span
                  role="tooltip"
                  className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-2 flex -translate-x-1/2 flex-col items-center whitespace-nowrap rounded-lg bg-foreground px-2 py-1 text-xs text-background opacity-0 shadow transition group-hover:opacity-100 group-focus-within:opacity-100"
                >
                  <span>
                    {m.meetingLabel} · {m.label} ↗
                  </span>
                  {missNote && <span className="opacity-70">{missNote}</span>}
                </span>
              </li>
            );
          })}
        </ol>
        <div className="flex justify-center gap-3 text-[11px] text-muted">
          <span>↓ Cut</span>
          <span>= Hold</span>
          <span>↑ Hike</span>
        </div>
      </div>

      <p className="flex items-center justify-center gap-1.5 text-xs text-muted">
        {missesByMeeting.size === 0 ? (
          "The favorite matched the decision every time."
        ) : (
          <>
            <span aria-hidden className={`h-2 w-2 shrink-0 ${MISS_DOT}`} />
            The favorite missed before {missesByMeeting.size} of {meetings.length} meetings.
            Point at one for details.
          </>
        )}
      </p>
    </section>
  );
}
