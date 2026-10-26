import type { Accuracy as AccuracyData } from "@/lib/accuracy";
import { CARD, THEMES } from "@/lib/theme";

const formatMonth = (iso: string) =>
  new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    year: "numeric",
    timeZone: "America/New_York",
  });

const formatDay = (iso: string) =>
  new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "America/New_York",
  });

export function Accuracy({ data }: { data: AccuracyData }) {
  const { horizons, meetings, misses } = data;
  if (meetings.length === 0) return null;

  return (
    <section
      aria-labelledby="accuracy-heading"
      className={`${CARD} gap-5`}
    >
      <div className="flex flex-col gap-1">
        <h2 id="accuracy-heading" className="text-base font-semibold tracking-tight">
          How accurate are the information?
        </h2>
        <p className="text-sm text-zinc-500">
          Based on previous data how often the favorite outcome matched the actual decision, over
          the last {meetings.length} Fed meetings
        </p>
      </div>

      <dl className="grid w-full grid-cols-3 gap-2 sm:gap-3">
        {horizons.map(({ label, correct, total }) => (
          <div
            key={label}
            className="flex flex-col items-center gap-0.5 rounded-2xl bg-zinc-50 px-2 py-3 dark:bg-white/5"
          >
            <dt className="order-2 text-xs text-zinc-500">{label}</dt>
            <dd className="order-1 text-3xl font-semibold tracking-tight">
              {total ? Math.round((correct / total) * 100) : 0}%
            </dd>
            <dd className="order-3 text-[11px] text-zinc-400">
              {correct} of {total}
            </dd>
          </div>
        ))}
      </dl>

      <div className="flex w-full flex-col gap-2">
        <ol className="flex flex-wrap justify-center gap-1.5" aria-label="Past Fed decisions">
          {meetings.map((m) => (
            <li key={m.resolvedAt} className="group relative">
              <span
                tabIndex={0}
                aria-label={`${formatDay(m.resolvedAt)}: ${m.label}`}
                className={`grid h-7 w-7 place-items-center rounded-lg bg-gradient-to-br text-white outline-none ring-offset-2 ring-offset-background focus-visible:ring-2 focus-visible:ring-zinc-400 ${THEMES[m.direction].text}`}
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
              </span>
              <span
                role="tooltip"
                className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-2 -translate-x-1/2 whitespace-nowrap rounded-lg bg-foreground px-2 py-1 text-xs text-background opacity-0 shadow transition group-hover:opacity-100 group-focus-within:opacity-100"
              >
                {formatDay(m.resolvedAt)} · {m.label}
              </span>
            </li>
          ))}
        </ol>
        <div className="flex justify-between text-[11px] text-zinc-400">
          <span>{formatMonth(meetings[0].resolvedAt)}</span>
          <span className="flex gap-3">
            <span>↓ Cut</span>
            <span>= Hold</span>
            <span>↑ Hike</span>
          </span>
          <span>{formatMonth(meetings[meetings.length - 1].resolvedAt)}</span>
        </div>
      </div>

      <p className="text-xs leading-5 text-zinc-500">
        {misses.length === 0
          ? "The favorite matched the decision every time."
          : misses
              .map(
                (m) =>
                  `${m.horizon[0].toUpperCase()}${m.horizon.slice(1)} the ${formatMonth(m.resolvedAt)} meeting, the favorite was ${m.predicted}; the Fed went with ${m.label}.`,
              )
              .join(" ")}
      </p>
    </section>
  );
}
