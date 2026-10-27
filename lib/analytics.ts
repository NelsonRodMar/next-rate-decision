// Cookieless, EU-hosted PostHog analytics, set up in instrumentation-client.ts.
//
// Events are declared in the markup: an element with data-track="event_name" sends
// that event when clicked, with its data-track-* attributes as properties, e.g.
//   <a data-track="reminder_added" data-track-bank="boj" data-track-calendar="google">
// This works from server components too, and keeps tracking out of the UI code.

// Set when a visitor opts out on the privacy page. Storing the objection itself is
// allowed without consent; nothing else is stored.
export const OPT_OUT_KEY = "analytics-opt-out";

// Every event says where it came from, so PostHog can keep production apart from
// local development and preview deployments (its "test account" filter, see README).
export type AnalyticsEnvironment = "production" | "preview" | "development";

export function analyticsEnvironment(hostname: string, siteUrl: string): AnalyticsEnvironment {
  // Local first: without NEXT_PUBLIC_SITE_URL, the site URL itself is localhost.
  if (hostname === "localhost" || hostname === "127.0.0.1") return "development";
  if (hostname === new URL(siteUrl).hostname) return "production";
  return "preview";
}

// Country properties for an ISO code such as "FR", under the names PostHog's own
// GeoIP uses. Cookieless events never get GeoIP (PostHog drops the IP first), so the
// country comes from Vercel instead (app/api/country/route.ts) and GeoIP is skipped.
export function countryProperties(code: string | null): Record<string, string | boolean> {
  if (!code || !/^[A-Z]{2}$/.test(code)) return {};
  const name = new Intl.DisplayNames(["en"], { type: "region" }).of(code) ?? code;
  return { $geoip_country_code: code, $geoip_country_name: name, $geoip_disable: true };
}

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
