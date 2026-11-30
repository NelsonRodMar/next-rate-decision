// Saves what Polymarket knows into data/polymarket.json (see lib/saved.ts), with each
// bank's official calendar. Run with `npm run polymarket`; a scheduled GitHub Action does
// too. Settled meetings never change, so they're only added. A forecast is replaced when
// it says something new or gets old, not for every small price move, and a calendar when
// the bank changes it, so the file only changes when it matters.
import { readFile, writeFile } from "node:fs/promises";
import { meetingsToSave } from "@/lib/accuracy";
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
    const { meetings, failures: skipped } = await meetingsToSave(bank.id, known);
    saved.meetings.push(...meetings);
    failures.push(...skipped.map((failure) => `${bank.id} ${failure}`));
    for (const { meeting } of meetings) {
      changes.push(`${bank.shortName}: ${meeting.meetingLabel} settled, ${meeting.label}`);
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

  // The official dates from the start of this year, for pages to fall back on while the
  // bank's site can't be read. Kept as they were if it can't be read now either.
  const thisYear = `${new Date().getUTCFullYear()}-01-01`;
  const calendar = (await bank.calendar())
    .filter((m) => m.decisionDay >= thisYear)
    .sort((a, b) => a.decisionDay.localeCompare(b.decisionDay));
  if (calendar.length === 0) {
    failures.push(`${bank.id} calendar`);
  } else if (JSON.stringify(calendar) !== JSON.stringify(saved.calendar)) {
    saved.calendar = calendar;
    changes.push(`${bank.shortName}: official dates saved, ${calendar.at(-1)!.label} the last`);
  }

  banks[bank.id] = saved;
}

// One item per line, so a new meeting is one new line in the diff.
const list = (items: unknown[]) =>
  items.length === 0
    ? "[]"
    : `[\n${items.map((item) => `        ${JSON.stringify(item)}`).join(",\n")}\n      ]`;
const bankJson = ({ meetings, forecast, calendar = [] }: SavedBank) =>
  `{\n      "forecast": ${JSON.stringify(forecast)},\n      "calendar": ${list(calendar)},\n      "meetings": ${list(meetings)}\n    }`;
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
