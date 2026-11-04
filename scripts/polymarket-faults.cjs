// For scripts/check-latency.mjs only, loaded with NODE_OPTIONS: makes Polymarket fail in
// this process, as POLYMARKET_FAULT says, and logs each request to POLYMARKET_LOG.
//   down: the connection fails    503: it answers with an error
//   slow: it takes 3 seconds      hang: it never answers, until the request gives up
// eslint-disable-next-line @typescript-eslint/no-require-imports -- loaded before any ES module
const { appendFileSync } = require("node:fs");

const realFetch = globalThis.fetch;
const { POLYMARKET_FAULT: fault, POLYMARKET_LOG: log } = process.env;

globalThis.fetch = async (input, init) => {
  const url = typeof input === "string" ? input : (input.url ?? String(input));
  if (!url.includes("polymarket.com")) return realFetch(input, init);
  if (log) appendFileSync(log, `${url}\n`);
  if (fault === "down") throw new TypeError("fetch failed (simulated outage)");
  if (fault === "503") return new Response("Unavailable", { status: 503 });
  if (fault === "hang") {
    await new Promise((_, reject) => {
      init?.signal?.addEventListener("abort", () => reject(init.signal.reason));
    });
  }
  if (fault === "slow") await new Promise((done) => setTimeout(done, 3000));
  return realFetch(input, init);
};
