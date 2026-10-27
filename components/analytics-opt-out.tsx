"use client";

import { useSyncExternalStore } from "react";
import { analyticsAllowed, OPT_OUT_KEY } from "@/lib/analytics";

type Status = "on" | "off" | "browser";

// The choice only changes through this switch, which reloads the page.
const subscribe = () => () => {};
const status = (): Status => {
  try {
    if (localStorage.getItem(OPT_OUT_KEY) === "1") return "off";
  } catch {}
  return analyticsAllowed() ? "on" : "browser";
};

// The privacy page's switch. It stores one flag in this browser and reloads, so
// analytics start or stop cleanly (PostHog's own opt-out would add its own storage).
export function AnalyticsOptOut() {
  // null on the server: the choice lives in the browser.
  const current = useSyncExternalStore(subscribe, status, () => null);

  const set = (optOut: boolean) => {
    try {
      if (optOut) localStorage.setItem(OPT_OUT_KEY, "1");
      else localStorage.removeItem(OPT_OUT_KEY);
    } catch {}
    location.reload();
  };

  if (current === "browser") {
    return (
      <p className="text-sm text-muted">
        Your browser asks sites not to track you (Do Not Track or Global Privacy
        Control), so analytics are off for you.
      </p>
    );
  }
  return (
    <div className="flex flex-col items-center gap-3">
      <p className="text-sm text-muted" aria-live="polite">
        {current === null
          ? "Checking your choice…"
          : current === "on"
            ? "Analytics are on for this browser."
            : "You opted out: analytics are off for this browser."}
      </p>
      {current !== null && (
        <button
          type="button"
          onClick={() => set(current === "on")}
          className="rounded-full bg-foreground px-5 py-2 text-sm font-medium text-background transition hover:opacity-85"
        >
          {current === "on" ? "Opt out of analytics" : "Opt back in"}
        </button>
      )}
    </div>
  );
}
