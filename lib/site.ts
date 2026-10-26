export const SITE_NAME = "Next Rate Decision";

// Set NEXT_PUBLIC_SITE_URL to the production domain (e.g. https://nextratedecision.com).
export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ??
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : "http://localhost:3000");
