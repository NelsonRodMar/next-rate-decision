// Cookieless, EU-hosted PostHog analytics, set up in instrumentation-client.ts.
//
// Events are declared in the markup: an element with data-track="event_name" sends
// that event when clicked, with its data-track-* attributes as properties, e.g.
//   <a data-track="reminder_added" data-track-bank="boj" data-track-calendar="google">
// This works from server components too, and keeps tracking out of the UI code.

// Set when a visitor opts out on the privacy page. Storing the objection itself is
// allowed without consent; nothing else is stored.
export const OPT_OUT_KEY = "analytics-opt-out";

type Navigator = globalThis.Navigator & { globalPrivacyControl?: boolean };

// Off for visitors who opted out, or whose browser asks not to be tracked.
export function analyticsAllowed() {
  const nav = navigator as Navigator;
  if (nav.globalPrivacyControl || nav.doNotTrack === "1") return false;
  try {
    return localStorage.getItem(OPT_OUT_KEY) !== "1";
  } catch {
    return true;
  }
}

// data-track-from-bank="fed" → { from_bank: "fed" }
export function trackedProperties(el: HTMLElement) {
  const props: Record<string, string> = {};
  for (const [key, value] of Object.entries(el.dataset)) {
    if (key.startsWith("track") && key.length > 5 && value !== undefined) {
      const name = key.slice(5).replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`).slice(1);
      props[name] = value;
    }
  }
  return props;
}

// Spread onto an element: {...track("printer_pressed")}, or with properties
// {...track("reminder_added", { bank: "boj", calendar: "google" })}.
export function track(event: string, props: Record<string, string> = {}) {
  return Object.fromEntries([
    ["data-track", event],
    ...Object.entries(props).map(([k, v]) => [`data-track-${k.replace(/_/g, "-")}`, v]),
  ]) as Record<`data-${string}`, string>;
}
