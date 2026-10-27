import posthog from "posthog-js";
import { analyticsAllowed, trackedProperties } from "@/lib/analytics";

const key = process.env.NEXT_PUBLIC_POSTHOG_KEY;

// Audience measurement that needs no consent banner (CNIL exemption): no cookies or
// browser storage, EU hosting, no session replay or autocapture, only the events
// declared with data-track (see lib/analytics.ts). Without a key, nothing runs.
if (key && analyticsAllowed()) {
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
  });

  // The clicked element is read as the click starts: by the time it bubbles up, React
  // may have re-rendered it (the Remind me button drops data-track once open).
  const clicks = new WeakMap<Event, { event: string; props: Record<string, string> }>();
  window.addEventListener(
    "click",
    (e) => {
      const el = (e.target as Element | null)?.closest<HTMLElement>("[data-track]");
      if (el?.dataset.track) clicks.set(e, { event: el.dataset.track, props: trackedProperties(el) });
    },
    { capture: true },
  );
  // It is sent once the click reaches the window: a carousel swipe stops its click
  // before that (see components/carousel.tsx), so it isn't counted as a bank click.
  window.addEventListener("click", (e) => {
    const click = clicks.get(e);
    if (click) posthog.capture(click.event, click.props);
  });
}
