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
export function DegenButton({ bank, position: p }: { bank: BankId; position: Position }) {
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
            <p className="font-semibold">If you put {money(STAKE)} on Polymarket now</p>
            <table className="mt-3 w-full text-right">
              <thead className="text-xs text-muted">
                <tr>
                  <th scope="col" className="pb-2 text-left font-medium">
                    If it&apos;s
                  </th>
                  <th scope="col" className="pb-2 font-medium">
                    You get
                  </th>
                  <th scope="col" className="pb-2 font-medium">
                    Profit
                  </th>
                  <th scope="col" className="pb-2 font-medium">
                    APR
                  </th>
                </tr>
              </thead>
              <tbody>
                <tr className="border-t border-black/5 dark:border-white/10">
                  <th scope="row" className="whitespace-nowrap py-2 text-left font-medium">
                    {p.label}
                  </th>
                  <td className="py-2">{money(p.payout)}</td>
                  <td className="py-2 text-emerald-600 dark:text-emerald-400">
                    +{money(p.profit)}
                  </td>
                  <td className="py-2">{p.apr === null ? "–" : percent(p.apr)}</td>
                </tr>
              </tbody>
            </table>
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
