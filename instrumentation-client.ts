import type { PostHog } from "posthog-js";
import {
  analyticsAllowed,
  analyticsEnvironment,
  countryProperties,
  trackedProperties,
} from "@/lib/analytics";
import { SITE_URL } from "@/lib/site";

const key = process.env.NEXT_PUBLIC_POSTHOG_KEY;

// Audience measurement that needs no consent banner (CNIL exemption): no cookies or
// browser storage, EU hosting, no session replay or autocapture, only the events
// declared with data-track (see lib/analytics.ts). Without a key, nothing runs.
function init(posthog: PostHog, key: string, country: string | null) {
  // Added to every event: where it came from, and the visitor's country.
  const context = {
    environment: analyticsEnvironment(location.hostname, SITE_URL),
    ...countryProperties(country),
  };
  posthog.init(key, {
    api_host: "/ingest", // proxied to PostHog EU by next.config.ts
    ui_host: "https://eu.posthog.com",
    defaults: "2026-08-30", // includes pageviews on client-side navigation
    cookieless_mode: "always",
    person_profiles: "identified_only",
    // Everything is configured here, so nothing can be switched on from the
    // PostHog dashboard without a code change.
    advanced_disable_flags: true,
    autocapture: false,
    rageclick: false,
    capture_dead_clicks: false,
    capture_heatmaps: false,
    capture_exceptions: false,
    capture_performance: { web_vitals: true, network_timing: false },
    disable_session_recording: true,
    disable_surveys: true,
    disable_web_experiments: true,
    mask_personal_data_properties: true,
    respect_dnt: true,
    before_send: (event) => {
      if (event) Object.assign(event.properties, context);
      return event;
    },
  });
}

// Only the country code comes back; null locally or if the request fails.
const visitorCountry = () =>
  fetch("/api/country")
    .then((res) => res.json() as Promise<{ country: string | null }>)
    .then(({ country }) => country)
    .catch(() => null);

if (key && analyticsAllowed()) {
  // Clicks made before PostHog has loaded wait here, then go out with the rest.
  const queued: [string, Record<string, string>][] = [];
  let send = (event: string, props: Record<string, string>) => {
    queued.push([event, props]);
  };

  // PostHog is about half the page's JavaScript: it loads once the page has loaded
  // and the browser is idle, so it never competes with the page itself. Web vitals
  // are still measured from the start (the browser keeps them until asked).
  const start = () =>
    Promise.all([import("posthog-js"), visitorCountry()]).then(([{ default: posthog }, country]) => {
      init(posthog, key, country);
      send = (event, props) => posthog.capture(event, props);
      for (const [event, props] of queued.splice(0)) send(event, props);
    });
  const whenIdle = () => {
    if ("requestIdleCallback" in window) requestIdleCallback(start, { timeout: 3000 });
    else setTimeout(start); // Safari
  };
  if (document.readyState === "complete") whenIdle();
  else window.addEventListener("load", whenIdle, { once: true });

  // The clicked element is read as the click starts: by the time it bubbles up, React
  // may have re-rendered it (the Remind me button drops data-track once open).
  const clicks = new WeakMap<Event, { event: string; props: Record<string, string> }>();
  window.addEventListener(
    "click",
    (e) => {
      const el = (e.target as Element | null)?.closest<HTMLElement>("[data-track]");
      if (el?.dataset.track && el.tagName !== "SELECT") clicks.set(e, { event: el.dataset.track, props: trackedProperties(el) });
    },
    { capture: true },
  );
  // It is sent once the click reaches the window: a carousel swipe stops its click
  // before that (see components/carousel.tsx), so it isn't counted as a bank click.
  window.addEventListener("click", (e) => {
    const click = clicks.get(e);
    if (click) send(click.event, click.props);
  });
  // A dropdown counts when its value changes, sent with what was picked. Opening it isn't
  // a choice.
  window.addEventListener("change", (e) => {
    const el = e.target as HTMLSelectElement;
    if (el.tagName === "SELECT" && el.dataset.track) {
      send(el.dataset.track, { ...trackedProperties(el), value: el.value });
    }
  });
}
