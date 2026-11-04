"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";

const BILL_MS = 1600; // matches --animate-bill

type Bill = { id: number; drift: number; spin: number };

// Dollar bills flying out of the money printer on the 404 page and the payout pill.
// Reduced-motion visitors get none: print() does nothing for them.
export function useBills() {
  const [bills, setBills] = useState<Bill[]>([]);
  const nextId = useRef(0);
  const calm = useRef(true);

  useEffect(() => {
    calm.current = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }, []);

  const print = useCallback((count: number) => {
    if (calm.current) return;
    const fresh = Array.from({ length: count }, () => ({
      id: nextId.current++,
      drift: Math.round((Math.random() - 0.5) * 120),
      spin: Math.round((Math.random() - 0.5) * 240),
    }));
    setBills((b) => [...b, ...fresh]);
    const ids = new Set(fresh.map((b) => b.id));
    setTimeout(() => setBills((b) => b.filter((x) => !ids.has(x.id))), BILL_MS);
  }, []);

  const flying = useMemo(
    () =>
      bills.map(({ id, drift, spin }) => (
        <span
          key={id}
          aria-hidden
          style={{ "--drift": `${drift}px`, "--spin": `${spin}deg` } as CSSProperties}
          className="pointer-events-none absolute left-1/2 top-[70%] grid h-5 w-10 animate-bill place-items-center rounded-[3px] border border-emerald-600/40 bg-emerald-100 font-mono text-[11px] font-bold text-emerald-700 shadow-sm dark:bg-emerald-900 dark:text-emerald-200"
        >
          $
        </span>
      )),
    [bills],
  );

  return { print, flying };
}
