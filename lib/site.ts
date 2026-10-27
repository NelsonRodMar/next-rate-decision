export const SITE_NAME = "Next Rate Decision";
export const SHORT_NAME = "Rate Decision"; // under the icon of the installed app
export const X_HANDLE = "NxtRateDecision";
export const X_URL = `https://x.com/${X_HANDLE}`;

// Set NEXT_PUBLIC_SITE_URL to the production domain (e.g. https://www.nextratedecision.com).
// Trailing slashes are dropped so paths can be appended ("…com" + "/boe"); an empty
// value counts as unset.
export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : "http://localhost:3000")
).replace(/\/+$/, "");
