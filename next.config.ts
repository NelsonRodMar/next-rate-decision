import type { NextConfig } from "next";

// Vercel doesn't read .env.example, so say so in the build log when a production
// build would fall back to the shortest production domain (see lib/site.ts).
if (process.env.VERCEL_ENV === "production" && !process.env.NEXT_PUBLIC_SITE_URL) {
  console.warn(
    `⚠ NEXT_PUBLIC_SITE_URL is not set: canonical links, share images, the sitemap and calendar reminders will use https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}. Set it under Settings → Environment Variables (see .env.example) and redeploy.`,
  );
}

const nextConfig: NextConfig = {
  /* config options here */
  experimental: {
    agentFeedback: true,
  },
  cacheComponents: true,
  // The Fed lives on the home page.
  async redirects() {
    return [{ source: "/fed", destination: "/", permanent: true }];
  },
  // Analytics go through the site's own domain to PostHog's EU region, so the data
  // stays in the EU and fewer ad blockers drop it (see instrumentation-client.ts).
  async rewrites() {
    return [
      { source: "/ingest/static/:path*", destination: "https://eu-assets.i.posthog.com/static/:path*" },
      { source: "/ingest/:path*", destination: "https://eu.i.posthog.com/:path*" },
    ];
  },
  // PostHog's API paths end with a slash; don't redirect them away from it.
  skipTrailingSlashRedirect: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
