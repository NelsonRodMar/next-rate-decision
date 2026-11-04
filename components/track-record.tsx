"use client";

import {
  createContext,
  useContext,
  useMemo,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import {
  backtest,
  DEFAULT_MEETINGS,
  DEFAULT_MEETINGS_ON_PHONES,
  summarize,
  type Accuracy,
  type Backtest,
  type DecidedMeeting,
} from "@/lib/track-record";

type TrackRecord = {
  available: number; // every past meeting a visitor can count
  count: number; // how many of the most recent ones count now
  setCount: (count: number) => void;
  accuracy: Accuracy;
  backtest: Backtest;
};

const Context = createContext<TrackRecord | null>(null);

const PHONE = "(max-width: 639px)"; // below Tailwind's sm

function subscribe(onChange: () => void) {
  const query = window.matchMedia(PHONE);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

// The number of meetings a visitor picked, for everything on the page that depends on
// it. It's kept in memory only, so it's back to the default on the next visit.
export function TrackRecordProvider({
  meetings,
  children,
}: {
  meetings: DecidedMeeting[];
  children: ReactNode;
}) {
  const [picked, setCount] = useState<number | null>(null);
  // Not known on the server: the page is prerendered, then adjusted in the browser.
  const onPhone = useSyncExternalStore(
    subscribe,
    () => window.matchMedia(PHONE).matches,
    () => false,
  );
  const fallback = onPhone ? DEFAULT_MEETINGS_ON_PHONES : DEFAULT_MEETINGS;
  const count = Math.min(picked ?? fallback, meetings.length);
  const value = useMemo(() => {
    const counted = meetings.slice(meetings.length - count);
    return {
      available: meetings.length,
      count,
      setCount,
      accuracy: summarize(counted),
      backtest: backtest(counted),
    };
  }, [meetings, count]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export function useTrackRecord() {
  const record = useContext(Context);
  if (!record) throw new Error("useTrackRecord needs a TrackRecordProvider");
  return record;
}
