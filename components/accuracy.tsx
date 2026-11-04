"use client";

import Link from "next/link";
import { useState } from "react";
import { track } from "@/lib/analytics";
import type { BankId } from "@/lib/banks";
import { useTrackRecord } from "@/components/track-record";
import { CARD, THEMES } from "@/lib/theme";

// A small marker on decisions the market got wrong at the selected horizon.
const MISS_DOT = "rounded-full bg-amber-500 ring-2 ring-white dark:ring-zinc-900";

export function Accuracy({
  bank,
  bankName,
  current,
}: {
  bank: BankId;
  bankName: string;
  current?: string; // the meeting page being viewed, e.g. "/fed/2026-09"
}) {
  const { accuracy, available, count, setCount } = useTrackRecord();
  const { horizons, meetings, misses } = accuracy;
  // The longest horizon first: it has the most misses to show.
  const [selected, setSelected] = useState(horizons[0]?.label);
  if (meetings.length === 0) return null;

  const horizon = horizons.find((h) => h.label === selected) ?? horizons[0];
  // The outcome the market expected, for each meeting it got wrong at this horizon.
  const missed = new Map(
    misses.filter((m) => m.horizon === horizon.label).map((m) => [m.decidedAt, m.predicted]),
  );
  const when = `${horizon.label[0].toUpperCase()}${horizon.label.slice(1)}`; // "1 month before"

  return (
    <section aria-labelledby="accuracy-heading" className={`${CARD} gap-5`}>
      <div className="flex flex-col gap-1">
        <h2 id="accuracy-heading" className="text-base font-semibold tracking-tight">
          How accurate are these forecasts?
        </h2>
        <p className="text-sm text-muted">
          Based on previous data, the accuracy is:
        </p>
      </div>

      <div
        role="radiogroup"
        aria-label="How long before each decision"
        className="grid w-full grid-cols-3 gap-2 sm:gap-3"
      >
        {horizons.map(({ label, correct, total }) => (
          <button
            key={label}
            type="button"
            role="radio"
            aria-checked={label === horizon.label}
            onClick={() => setSelected(label)}
            {...track("track_record_horizon_selected", { bank, horizon: label })}
            className="flex flex-col items-center gap-0.5 rounded-2xl bg-zinc-50 px-2 py-3 ring-1 ring-transparent transition hover:bg-zinc-100 aria-checked:bg-zinc-100 aria-checked:ring-black/10 dark:bg-white/5 dark:hover:bg-white/10 dark:aria-checked:bg-white/10 dark:aria-checked:ring-white/20"
          >
            <span className="text-3xl font-semibold tracking-tight">
              {total ? Math.round((correct / total) * 100) : 0}%
            </span>
            <span className="text-xs text-muted">{label}</span>
            <span className="text-[11px] text-muted">
              {correct} of {total}
            </span>
          </button>
        ))}
      </div>

      <div className="flex w-full flex-col gap-2">
        <p className="text-sm text-muted">
          The{" "}
          <select
            aria-label="How many previous decisions to count"
            value={count}
            onChange={(e) => setCount(Number(e.target.value))}
            {...track("track_record_meetings_selected", { bank })}
            className="cursor-pointer rounded-lg border border-black/10 bg-white px-1.5 py-0.5 font-semibold text-foreground transition hover:border-black/30 dark:border-white/20 dark:bg-zinc-900 dark:hover:border-white/40"
          >
            {Array.from({ length: available }, (_, i) => i + 1).map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>{" "}
          previous {count === 1 ? "decision was" : "decisions were"}:
        </p>
        <ol className="flex flex-wrap justify-center gap-1 sm:gap-1.5" aria-label={`Past ${bankName} decisions`}>
          {meetings.map((m) => {
            const predicted = missed.get(m.decidedAt);
            const missNote = predicted && `Market expected ${predicted} ${horizon.label}`;
            return (
              <li key={m.decidedAt} className="group relative">
                <Link
                  href={m.path}
                  aria-current={m.path === current ? "page" : undefined}
                  {...track("past_meeting_clicked", { bank, meeting: m.path.split("/")[2] })}
                  aria-label={`${m.meetingLabel} meeting: ${m.label}.${missNote ? ` The market got it wrong: it expected ${predicted} ${horizon.label}.` : ""} See this meeting`}
                  className={`grid h-7 w-7 place-items-center rounded-lg bg-gradient-to-br text-white outline-none ring-offset-2 ring-offset-background transition hover:scale-110 focus-visible:ring-2 focus-visible:ring-zinc-400 aria-[current=page]:ring-2 aria-[current=page]:ring-zinc-900 dark:aria-[current=page]:ring-white ${THEMES[m.direction].text}`}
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
                </Link>
                {predicted && (
                  <span
                    aria-hidden
                    className={`pointer-events-none absolute -right-0.5 -top-0.5 h-2 w-2 ${MISS_DOT}`}
                  />
                )}
                <span
                  role="tooltip"
                  className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-2 flex -translate-x-1/2 flex-col items-center whitespace-nowrap rounded-lg bg-foreground px-2 py-1 text-xs text-background opacity-0 shadow transition group-hover:opacity-100 group-focus-within:opacity-100"
                >
                  <span>
                    {m.meetingLabel} · {m.label}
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

      <p aria-live="polite" className="flex items-center justify-center gap-1.5 text-xs text-muted">
        {missed.size === 0 ? (
          `${when}, the market called every decision right.`
        ) : (
          <>
            <span aria-hidden className={`h-2 w-2 shrink-0 ${MISS_DOT}`} />
            {when}, the market got {missed.size} of {horizon.total} meetings wrong.
          </>
        )}
      </p>
    </section>
  );
}
