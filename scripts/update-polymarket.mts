// Saves what Polymarket knows into data/polymarket.json (see lib/saved.ts). Run with
// `npm run polymarket`; a scheduled GitHub Action does too. Settled meetings never change,
// so they're only added. A forecast is replaced when it says something new or gets old,
// not for every small price move, so the file only changes when it matters.
import { readFile, writeFile } from "node:fs/promises";
import { fetchSettledMeetings, getCalls, getOdds, scoreMeeting } from "@/lib/accuracy";
import { BANK_LIST, type BankId } from "@/lib/banks";
import { fetchNextDecision } from "@/lib/polymarket";
import type { SavedBank } from "@/lib/saved";

const FILE = new URL("../data/polymarket.json", import.meta.url);
const FORECAST_MAX_AGE_MS = 7 * 86_400_000;

const message = (error: unknown) => (error instanceof Error ? error.message : String(error));

const before = await readFile(FILE, "utf8");
const { banks } = JSON.parse(before) as { banks: Partial<Record<BankId, SavedBank>> };
const failures: string[] = [];
const changes: string[] = [];

for (const bank of BANK_LIST) {
  const saved: SavedBank = banks[bank.id] ?? { meetings: [], forecast: null };
  const known = new Set(saved.meetings.map((m) => m.meeting.decidedAt));

  try {
    for (const settled of await fetchSettledMeetings(bank.id, true)) {
      if (known.has(settled.meeting.decidedAt)) continue;
      // Saved only when complete; if a price history failed, the next run tries again.
      const odds = await getOdds(settled);
      if (!odds || !(await getCalls(settled.event!))) {
        failures.push(`${bank.id} ${settled.meeting.path}: price history unavailable`);
        continue;
      }
      saved.meetings.push({ ...(await scoreMeeting(settled)), odds });
      changes.push(`${bank.shortName}: ${settled.meeting.meetingLabel} settled, ${settled.meeting.label}`);
    }
    saved.meetings.sort((a, b) => a.meeting.decidedAt.localeCompare(b.meeting.decidedAt));
  } catch (error) {
    failures.push(`${bank.id} meetings: ${message(error)}`);
  }

  try {
    const next = await fetchNextDecision(bank.id);
    const last = saved.forecast;
    const changed =
      !last ||
      last.implied.label !== next.implied.label ||
      last.announcementDate !== next.announcementDate ||
      Date.now() - new Date(last.updatedAt).getTime() > FORECAST_MAX_AGE_MS;
    if (changed) {
      saved.forecast = next;
      changes.push(`${bank.shortName}: forecast is ${next.implied.label} for ${next.meetingLabel}`);
    }
  } catch (error) {
    failures.push(`${bank.id} forecast: ${message(error)}`);
  }

  banks[bank.id] = saved;
}

// One meeting per line, so a new meeting is one new line in the diff.
const bankJson = ({ meetings, forecast }: SavedBank) =>
  `{\n      "forecast": ${JSON.stringify(forecast)},\n      "meetings": [\n${meetings
    .map((m) => `        ${JSON.stringify(m)}`)
    .join(",\n")}\n      ]\n    }`;
const after = `{\n  "banks": {\n${BANK_LIST.filter((b) => banks[b.id])
  .map((b) => `    "${b.id}": ${bankJson(banks[b.id]!)}`)
  .join(",\n")}\n  }\n}\n`;

if (after !== before) await writeFile(FILE, after);

for (const bank of BANK_LIST) {
  console.log(`${bank.id}: ${banks[bank.id]?.meetings.length ?? 0} meetings`);
}
console.log(after === before ? "No changes." : "Updated data/polymarket.json.");
for (const failure of failures) console.warn(`Couldn't read ${failure}`);
// For the workflow's email (.github/workflows/polymarket.yml).
if (process.env.CHANGES_FILE) await writeFile(process.env.CHANGES_FILE, changes.join("\n"));
