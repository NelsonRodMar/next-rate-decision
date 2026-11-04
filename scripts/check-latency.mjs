// Checks that pages stay fast, and that nothing breaks, however Polymarket behaves. It
// builds the site and serves it while scripts/polymarket-faults.cjs makes Polymarket fail.
// Run with `npm run test:latency`, or `npm run test:latency -- hang` for one scenario.
// It takes about 4 minutes: pages need a minute to notice an outage or a recovery.
import { spawn } from "node:child_process";
import { appendFileSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";

const PORT = 3200;
const BASE = `http://localhost:${PORT}`;
const FAULTS = new URL("polymarket-faults.cjs", import.meta.url).pathname;
const LOG = join(mkdtempSync(join(tmpdir(), "latency-")), "requests.log");

// Pages cached since the build, and past meetings built on their first visit.
const BUILT = ["/", "/ecb", "/rba"];
const PAST = ["/fed/2025-12", "/fed/2023-07", "/ecb/2025-12", "/boj/2026-06", "/boc/2025-07"];

const MS = { built: 2000, past: 10_000, down: 5000, stuck: 30_000 };
const MAX_BUILD_REQUESTS = 100; // 502 before settled meetings were saved in the repo
const REFRESH_WAIT_MS = 70_000; // cacheLife("minutes") refreshes pages after a minute

const NOTICE = /isn(&#x27;|')t responding/;
const results = [];

function check(name, ok, detail = "") {
  results.push({ name, ok, detail });
  console.log(`${ok ? "✓" : "✗"} ${name}${detail ? ` (${detail})` : ""}`);
}

const env = (fault) => ({
  ...process.env,
  NEXT_PUBLIC_POSTHOG_KEY: "phc_e2e_placeholder",
  NODE_OPTIONS: `--require ${FAULTS}`,
  POLYMARKET_FAULT: fault,
  POLYMARKET_LOG: LOG,
});

const requests = () => {
  try {
    return readFileSync(LOG, "utf8").split("\n").length - 1;
  } catch {
    return 0;
  }
};

function build(fault = "") {
  writeFileSync(LOG, "");
  return new Promise((resolve) => {
    const child = spawn("npx", ["next", "build"], { env: env(fault), stdio: ["ignore", "pipe", "pipe"] });
    let output = "";
    child.stdout.on("data", (chunk) => (output += chunk));
    child.stderr.on("data", (chunk) => (output += chunk));
    child.on("exit", (code) => {
      if (code !== 0) console.log(output.slice(-2000));
      resolve(code);
    });
  });
}

async function serve(fault, run) {
  const server = spawn("npx", ["next", "start", "--port", String(PORT)], {
    env: env(fault),
    stdio: "ignore",
    detached: true,
  });
  try {
    for (let i = 0; i < 60; i++) {
      const up = await fetch(`${BASE}/privacy`).catch(() => null);
      if (up?.ok) break;
      await sleep(500);
    }
    await run();
  } finally {
    // It may never have started, after a failed build.
    try {
      process.kill(-server.pid);
    } catch {}
    await sleep(1000);
  }
}

// The whole page, however long it takes: a page can start and then never finish.
async function get(path, limitMs) {
  const start = performance.now();
  try {
    const res = await fetch(BASE + path, { signal: AbortSignal.timeout(limitMs + 5000) });
    const html = await res.text();
    return { ms: Math.round(performance.now() - start), status: res.status, html };
  } catch {
    return { ms: limitMs + 5000, status: 0, html: "" };
  }
}

const hasContent = (html) => /<title[^>]*>[^<]*Rate Decision/.test(html);

async function checkPages(label, paths, limitMs) {
  for (const path of paths) {
    const { ms, status, html } = await get(path, limitMs);
    check(`${label}: ${path} loads in under ${limitMs} ms`, status === 200 && hasContent(html) && ms <= limitMs, `${ms} ms`);
  }
}

// A page's next visit after the refresh window: the first one still gets the cached copy.
async function afterRefresh(path) {
  await get(path, MS.built);
  await sleep(REFRESH_WAIT_MS);
  await get(path, MS.built);
  await sleep(5000);
  return get(path, MS.built);
}

const SCENARIOS = {
  async healthy() {
    const code = await build();
    check("Healthy: the build succeeds", code === 0);
    const count = requests();
    check(`Healthy: the build makes at most ${MAX_BUILD_REQUESTS} Polymarket requests`, count <= MAX_BUILD_REQUESTS, `${count}`);
    await serve("", async () => {
      await checkPages("Healthy", BUILT, MS.built);
      await checkPages("Healthy", PAST, MS.past);
      const { html } = await get("/", MS.built);
      check("Healthy: no outage notice", !NOTICE.test(html));
    });
  },
  async down() {
    await serve("down", async () => {
      await checkPages("Polymarket down", BUILT, MS.built);
      await checkPages("Polymarket down", PAST, MS.down);
      const { ms, html } = await afterRefresh("/");
      check(`Polymarket down: the home page stays under ${MS.built} ms`, ms <= MS.built, `${ms} ms`);
      check("Polymarket down: it says this is the last forecast", NOTICE.test(html));
      check("Polymarket down: it keeps the Brrr pill, with the last price", html.includes(">Brrr<"));
    });
  },
  async errors() {
    await serve("503", () => checkPages("Polymarket errors", PAST, MS.down));
  },
  async hang() {
    await serve("hang", () => checkPages("Polymarket never answers", PAST, MS.stuck));
  },
  async slow() {
    await serve("slow", () => checkPages("Polymarket slow", PAST, MS.stuck));
  },
  async deploy() {
    rmSync(".next", { recursive: true, force: true });
    const code = await build("down");
    check("Deploying during an outage: the build succeeds", code === 0);
    await serve("", async () => {
      const first = await get("/", MS.built);
      check("Deploying during an outage: it shows the last forecast", NOTICE.test(first.html));
      check("Deploying during an outage: it keeps the Brrr pill", first.html.includes(">Brrr<"));
      const { html } = await afterRefresh("/");
      check("Polymarket back: the notice goes away", !NOTICE.test(html));
      check("Polymarket back: the Brrr pill is still there", html.includes(">Brrr<"));
    });
  },
};

const only = process.argv.slice(2);
// Scenarios that serve the site use the build of the one before: "healthy" comes first.
const names = only.length ? ["healthy", ...only.filter((n) => n !== "healthy")] : Object.keys(SCENARIOS);
for (const name of names) {
  console.log(`\n${name}`);
  await SCENARIOS[name]();
}

const failed = results.filter((r) => !r.ok);
const summary = [
  "| | Check | Measured |",
  "| --- | --- | --- |",
  ...results.map((r) => `| ${r.ok ? "✅" : "❌"} | ${r.name} | ${r.detail} |`),
].join("\n");
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${summary}\n`);

console.log(`\n${results.length - failed.length} of ${results.length} checks passed.`);
process.exit(failed.length ? 1 : 0);
