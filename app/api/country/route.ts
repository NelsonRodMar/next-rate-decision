// The visitor's country code (e.g. "FR"), as Vercel's network sees it, for analytics.
// Only the country leaves this route: the IP address is never read or stored.
// Locally, without Vercel in front, it is null.
export function GET(request: Request) {
  return Response.json(
    { country: request.headers.get("x-vercel-ip-country") },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}
