"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useBills } from "@/components/bills";
import { useTrackRecord } from "@/components/track-record";
import { track } from "@/lib/analytics";
import type { BankId } from "@/lib/banks";
import { STAKE, type Position } from "@/lib/degen";

// "$100", "$139.60", "$1,684".
const money = (n: number) => {
  const digits = n < 1000 && !Number.isInteger(n) ? 2 : 0;
  return n.toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
};

// "15 Fed predictions", "1 Fed prediction".
const plural = (n: number, bank: string) => `${n} ${bank} prediction${n === 1 ? "" : "s"}`;

const BILL_EVERY_MS = 2500;
const BURST = 8;

const GAIN = "text-emerald-600 dark:text-emerald-400";
const LOSS = "text-rose-600 dark:text-rose-400";

// The payout at a glance, and what it means once opened. Opening it is kept in memory
// only, so it's closed again on the next visit: nothing is stored in the browser.
export function DegenButton({
  bank,
  bankName,
  position: p,
  url,
}: {
  bank: BankId;
  bankName: string;
  position: Position;
  url: string; // the market on Polymarket, with our referral code
}) {
  const [on, setOn] = useState(false);
  const panel = useId();
  const card = useRef<HTMLDivElement>(null);
  const { print, flying } = useBills();

  // A bill now and then, until it's opened.
  useEffect(() => {
    if (on) return;
    const id = setInterval(() => print(1), BILL_EVERY_MS);
    return () => clearInterval(id);
  }, [on, print]);

  // On screens too short for it, opening brings the whole card into view, so the link to
  // Polymarket is there without scrolling. It doesn't move when the card already fits.
  useEffect(() => {
    if (!on) return;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    card.current?.scrollIntoView({ block: "nearest", behavior: reduced ? "auto" : "smooth" });
  }, [on]);

  // None if the track record can't be read.
  const { backtest } = useTrackRecord();
  const net = backtest.returned - backtest.staked;
  const hasRecord = backtest.meetings > 0;
  return (
    <div className="flex w-full flex-col items-center gap-3">
      <button
        type="button"
        aria-expanded={on}
        aria-controls={panel}
        onClick={() => {
          if (!on) print(BURST);
          setOn(!on);
        }}
        {...track("brrr_toggled", { bank, state: on ? "off" : "on" })}
        className="relative z-20 flex items-center gap-2.5 rounded-full border border-amber-400/70 bg-amber-100 py-2 pl-2 pr-4 text-sm font-semibold text-amber-950 shadow-md shadow-amber-500/20 transition hover:-translate-y-0.5 hover:bg-amber-200 dark:bg-amber-500/15 dark:text-amber-200 dark:hover:bg-amber-500/25"
      >
        <span className="flex items-center gap-1 rounded-full bg-amber-400 px-2.5 py-1 text-xs font-bold uppercase tracking-wide text-amber-950">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2.5}
            strokeLinecap="round"
            strokeLinejoin="round"
            className="h-3.5 w-3.5 motion-safe:animate-brrr"
            aria-hidden
          >
            <path d="M6 9V3h12v6" />
            <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
            <rect x="6" y="14" width="12" height="8" rx="1" />
          </svg>
          Brrr
        </span>
        <span className="whitespace-nowrap">
          {money(STAKE)} → {money(p.payout)} if {p.label}
        </span>
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={2.5}
          strokeLinecap="round"
          strokeLinejoin="round"
          className={`h-4 w-4 shrink-0 transition ${on ? "rotate-180" : ""}`}
          aria-hidden
        >
          <path d="m6 9 6 6 6-6" />
        </svg>
        {flying}
      </button>

      {on && (
        <div
          ref={card}
          id={panel}
          className="flex w-full max-w-md scroll-my-4 flex-col items-center gap-3 rounded-3xl border border-black/5 bg-white/80 p-4 text-sm leading-6 shadow-sm backdrop-blur dark:border-white/10 dark:bg-white/5"
        >
          <p>
            <strong>{money(STAKE)}</strong> on <strong>{p.label}</strong> pays{" "}
            <strong>{money(p.payout)}</strong> if it happens:{" "}
            <strong className={GAIN}>+{money(p.profit)}</strong>.{!hasRecord && "*"}
          </p>
          {hasRecord && (
            <p>
              {/* Rolling winnings over only ends above $0 if every call was right. */}
              {backtest.compounded > 0 ? (
                <>
                  <strong>{money(STAKE)}</strong> on our last {plural(backtest.meetings, bankName)}, a week before, winnings rolled over:{" "}
                  <strong className={GAIN}>{money(backtest.compounded)}</strong> today.*
                </>
              ) : (
                <>
                  <strong>{money(STAKE)}</strong> on each of our last {plural(backtest.meetings, bankName)}, a week before:{" "}
                  <strong>
                    {money(backtest.staked)} in, {money(backtest.returned)} back
                  </strong>{" "}
                  (
                  <strong className={net >= 0 ? GAIN : LOSS}>
                    {net >= 0 ? "+" : "-"}
                    {money(Math.abs(net))}
                  </strong>
                  ).*
                </>
              )}
            </p>
          )}
          {/* A referral link, marked like the footer's (see SiteFooter). */}
          <a
            href={url}
            {...track("polymarket_clicked", { bank, from: "brrr" })}
            target="_blank"
            rel="sponsored noopener"
            className="inline-flex items-center gap-1.5 rounded-full bg-amber-400 px-4 py-2 font-semibold text-amber-950 shadow-sm transition hover:bg-amber-300"
          >
            Take this position on Polymarket
            <span aria-hidden>→</span>
          </a>
        </div>
      )}
    </div>
  );
}
