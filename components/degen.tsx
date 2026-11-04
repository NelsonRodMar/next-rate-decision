"use client";

import { useId, useState } from "react";
import { track } from "@/lib/analytics";
import type { BankId } from "@/lib/banks";
import { STAKE, type Position } from "@/lib/degen";

const money = (n: number) =>
  n.toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 0,
    maximumFractionDigits: n < 1000 && !Number.isInteger(n) ? 2 : 0,
  });

const percent = (n: number) => `${Math.round(n * 100).toLocaleString("en-US")}%`;

// Turns on what a position on Polymarket would pay. It's kept in memory only, so it's
// off again on the next visit: nothing is stored in the browser.
export function DegenButton({
  bank,
  position: p,
  url,
}: {
  bank: BankId;
  position: Position;
  url: string; // the market on Polymarket, with our referral code
}) {
  const [on, setOn] = useState(false);
  const panel = useId();

  const left = Math.ceil(p.days);
  return (
    <>
      <button
        type="button"
        aria-expanded={on}
        aria-controls={panel}
        onClick={() => setOn(!on)}
        {...track("degen_toggled", { bank, state: on ? "off" : "on" })}
        className={`flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium shadow-sm backdrop-blur transition ${
          on
            ? "border-amber-400/60 bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300"
            : "border-black/5 bg-white/70 text-zinc-600 hover:text-foreground dark:border-white/10 dark:bg-white/5 dark:text-zinc-300"
        }`}
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
          className="h-4 w-4"
          aria-hidden
        >
          <path d="M13 2 4 14h7l-1 8 9-12h-7l1-8Z" />
        </svg>
        Degen
      </button>

      {on && (
        // Its own row under the buttons, whatever the screen's width.
        <div id={panel} className="flex basis-full justify-center">
          <div className="w-full max-w-md rounded-3xl border border-black/5 bg-white/80 p-4 text-sm shadow-sm backdrop-blur dark:border-white/10 dark:bg-white/5">
            <p className="text-base leading-7">
              Put <strong>{money(STAKE)}</strong> on <strong>{p.label}</strong> and you&apos;d get{" "}
              <strong>{money(p.payout)}</strong> back if it happens:{" "}
              <strong className="text-emerald-600 dark:text-emerald-400">
                +{money(p.profit)}
              </strong>{" "}
              profit
              {p.apr !== null && (
                <>
                  , a <strong>{percent(p.apr)} APR</strong> over the next {left} days
                </>
              )}
              .
            </p>
            <a
              href={url}
              {...track("polymarket_clicked", { bank, from: "degen" })}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-amber-400 px-4 py-2 font-semibold text-amber-950 shadow-sm transition hover:bg-amber-300"
            >
              Take this position on Polymarket
              <span aria-hidden>→</span>
            </a>
            <p className="mt-3 text-left text-xs leading-5 text-muted">
              {p.apr !== null &&
                `APR is the profit annualized over the ${left} days until the decision, without compounding. `}
              The data are based on current Polymarket prices, before fees and slippage.
            </p>
          </div>
        </div>
      )}
    </>
  );
}
