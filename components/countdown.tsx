"use client";

import { useSyncExternalStore } from "react";

function subscribe(onTick: () => void) {
  const id = setInterval(onTick, 1000);
  return () => clearInterval(id);
}

// Whole seconds, so the snapshot stays stable between ticks.
const nowInSeconds = () => Math.floor(Date.now() / 1000);

export function Countdown({
  target,
  approximate = false,
}: {
  target: string;
  approximate?: boolean; // the bank sets no fixed announcement time
}) {
  // null on the server: the page is prerendered, so "now" is only known in the browser.
  const now = useSyncExternalStore(subscribe, nowInSeconds, () => null);
  const remaining =
    now === null ? null : Math.floor(new Date(target).getTime() / 1000) - now;

  if (remaining !== null && remaining <= 0) {
    return (
      <p className="text-sm font-medium text-zinc-600 dark:text-zinc-300">
        {approximate
          ? "The decision is due any moment now."
          : "The decision is out. The next meeting will appear shortly."}
      </p>
    );
  }

  const units = [
    ["days", 86_400],
    ["hours", 3_600],
    ["min", 60],
    ["sec", 1],
  ] as const;

  return (
    <div className="flex gap-2 sm:gap-3" aria-label="Time until the announcement">
      {units.map(([label, seconds], i) => {
        const value =
          remaining === null
            ? null
            : i === 0
              ? Math.floor(remaining / seconds)
              : Math.floor((remaining % units[i - 1][1]) / seconds);
        return (
          <div
            key={label}
            className="flex w-16 flex-col items-center rounded-2xl border border-black/5 bg-white/70 py-2 shadow-sm backdrop-blur sm:w-20 dark:border-white/10 dark:bg-white/5"
          >
            <span className="font-mono text-2xl font-semibold tabular-nums sm:text-3xl">
              {value === null ? "--" : String(value).padStart(2, "0")}
            </span>
            <span className="text-[11px] uppercase tracking-wider text-muted">
              {label}
            </span>
          </div>
        );
      })}
    </div>
  );
}
