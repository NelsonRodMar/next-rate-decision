"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { track } from "@/lib/analytics";

const START_TRILLIONS = 4.04; // a nod to the 404
const PER_PRESS = 1;
const BILL_MS = 1600; // matches --animate-bill
const AUTO_MS = 700;

type Bill = { id: number; drift: number; spin: number };

// The 404 page's "0": a money printer that goes brrr. It prints a bill now and then
// on its own; pressing it prints a burst and adds to the (made up) total.
// Reduced-motion visitors get a still printer and just the counter.
export function MoneyPrinter({ className = "" }: { className?: string }) {
  const [bills, setBills] = useState<Bill[]>([]);
  const [printed, setPrinted] = useState(START_TRILLIONS);
  const nextId = useRef(0);
  const calm = useRef(true);

  const print = (count: number) => {
    if (calm.current) return;
    const fresh = Array.from({ length: count }, () => ({
      id: nextId.current++,
      drift: Math.round((Math.random() - 0.5) * 120),
      spin: Math.round((Math.random() - 0.5) * 240),
    }));
    setBills((b) => [...b, ...fresh]);
    const ids = new Set(fresh.map((b) => b.id));
    setTimeout(() => setBills((b) => b.filter((x) => !ids.has(x.id))), BILL_MS);
  };

  useEffect(() => {
    calm.current = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (calm.current) return;
    const id = setInterval(() => print(1), AUTO_MS);
    return () => clearInterval(id);
  }, []);

  return (
    <span className={`relative flex flex-col items-center ${className}`}>
      <button
        type="button"
        onClick={() => {
          setPrinted((p) => p + PER_PRESS);
          print(6);
        }}
        aria-label="Print more money"
        {...track("printer_pressed")}
        className="group relative z-10 grid h-20 w-20 place-items-center rounded-3xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-lg transition active:scale-95 sm:h-28 sm:w-28 dark:from-emerald-300 dark:to-teal-400"
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
          className="h-10 w-10 animate-brrr sm:h-14 sm:w-14"
          aria-hidden
        >
          <path d="M6 9V3h12v6" />
          <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
          <rect x="6" y="14" width="12" height="8" rx="1" />
          <path d="M12 16.5v3M10.5 17.5h2.25a.75.75 0 0 1 0 1.5h-1.5" />
        </svg>
        <span
          aria-hidden
          className="absolute -right-3 -top-3 rotate-12 animate-brrr rounded-full bg-foreground px-2 py-0.5 text-[11px] font-bold tracking-wide text-background shadow"
        >
          brrr
        </span>
      </button>

      {bills.map(({ id, drift, spin }) => (
        <span
          key={id}
          aria-hidden
          style={{ "--drift": `${drift}px`, "--spin": `${spin}deg` } as CSSProperties}
          className="pointer-events-none absolute left-1/2 top-[70%] grid h-5 w-10 animate-bill place-items-center rounded-[3px] border border-emerald-600/40 bg-emerald-100 font-mono text-[11px] font-bold text-emerald-700 shadow-sm dark:bg-emerald-900 dark:text-emerald-200"
        >
          $
        </span>
      ))}

      <span
        aria-live="polite"
        className="absolute top-full mt-2 whitespace-nowrap font-mono text-xs tabular-nums text-muted"
      >
        ${printed.toFixed(2)}T printed
      </span>
    </span>
  );
}
