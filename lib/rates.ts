import { cacheLife } from "next/cache";
import type { BankId } from "@/lib/banks";
import { fetchCalendarPage } from "@/lib/calendars";
import { MONTHS } from "@/lib/time";

// A bank's policy rate as its own data publishes it.
export type PolicyRate = {
  value: string; // "3.75% to 4.00%", "2.50%", "around 1.25%"
  asOf?: string; // YYYY-MM-DD, the day of the published figure
  since?: string; // YYYY-MM-DD, the day it last changed, when the source says so
};

const percent = (n: number | string) => `${Number(n).toFixed(2)}%`;

// "30 Sep 2026" → "2026-09-30".
function isoFromDayMonthYear(text: string) {
  const [day, month, year] = text.trim().split(/\s+/);
  const m = MONTHS.findIndex((name) => name.startsWith(month.slice(0, 3)));
  if (m < 0) throw new Error(`Unknown month in "${text}"`);
  return `${year}-${String(m + 1).padStart(2, "0")}-${day.padStart(2, "0")}`;
}

async function get(url: string, source: string) {
  const res = await fetchCalendarPage(url);
  if (!res.ok) throw new Error(`${source} responded ${res.status}`);
  return res;
}

const SOURCES: Record<BankId, () => Promise<PolicyRate>> = {
  // The New York Fed publishes the target range with each day's effective rate.
  fed: async () => {
    const res = await get(
      "https://markets.newyorkfed.org/api/rates/unsecured/effr/last/1.json",
      "New York Fed",
    );
    const [r] = ((await res.json()) as {
      refRates: { effectiveDate: string; targetRateFrom: number; targetRateTo: number }[];
    }).refRates;
    return { value: `${percent(r.targetRateFrom)} to ${percent(r.targetRateTo)}`, asOf: r.effectiveDate };
  },
  ecb: async () => {
    const res = await get(
      "https://data-api.ecb.europa.eu/service/data/FM/D.U2.EUR.4F.KR.DFR.LEV?lastNObservations=1&format=csvdata",
      "ECB Data Portal",
    );
    const [header, row] = (await res.text()).trim().split("\n").map((line) => line.split(","));
    return {
      value: percent(row[header.indexOf("OBS_VALUE")]),
      asOf: row[header.indexOf("TIME_PERIOD")],
    };
  },
  // Rows like "27 Oct 2026,3.75", oldest first.
  boe: async () => {
    // The last month is enough: the series has a value for every business day.
    const from = new Date(Date.now() - 30 * 86_400_000);
    const day = `${from.getUTCDate()}/${MONTHS[from.getUTCMonth()].slice(0, 3)}/${from.getUTCFullYear()}`;
    const res = await get(
      `https://www.bankofengland.co.uk/boeapps/database/_iadb-fromshowcolumns.asp?csv.x=yes&Datefrom=${day}&Dateto=now&SeriesCodes=IUDBEDR&CSVF=TN&UsingCodes=Y&VPD=Y&VFD=N`,
      "Bank of England database",
    );
    const [date, value] = (await res.text()).trim().split("\n").at(-1)!.split(",");
    return { value: percent(value), asOf: isoFromDayMonthYear(date) };
  },
  // The home page states the guideline: "…the uncollateralized overnight call rate to
  // remain at around 1.25 percent."
  boj: async () => {
    const res = await get("https://www.boj.or.jp/en/index.htm", "Bank of Japan");
    const match = (await res.text()).match(/call rate to remain at around ([\d.]+) percent/);
    if (!match) throw new Error("Bank of Japan guideline not found");
    return { value: `around ${percent(match[1])}` };
  },
  // Changes, newest first: <th scope="row">30 Sep 2026</th> <td>+0.25</td> <td>4.60</td>.
  rba: async () => {
    const res = await get("https://www.rba.gov.au/statistics/cash-rate/", "RBA");
    const match = (await res.text()).match(
      /<tbody[\s\S]*?<th scope="row">([^<]+)<\/th>\s*<td>[^<]*<\/td>\s*<td>([\d.]+)<\/td>/,
    );
    if (!match) throw new Error("RBA cash rate not found");
    return { value: percent(match[2]), since: isoFromDayMonthYear(match[1]) };
  },
  boc: async () => {
    const res = await get(
      "https://www.bankofcanada.ca/valet/observations/V39079/json?recent=1",
      "Bank of Canada Valet",
    );
    const [o] = ((await res.json()) as { observations: { d: string; V39079: { v: string } }[] })
      .observations;
    return { value: percent(o.V39079.v), asOf: o.d };
  },
};

// The bank's policy rate now, or null if its data can't be read: pages then leave the
// question out, and the next request tries again soon. Throwing would fail the page
// (see calendarUnavailable).
export async function getPolicyRate(bankId: BankId): Promise<PolicyRate | null> {
  "use cache";
  try {
    const rate = await SOURCES[bankId]();
    cacheLife("hours");
    return rate;
  } catch (error) {
    console.warn(`${error instanceof Error ? error.message : error}; leaving out the current rate`);
    cacheLife("minutes");
    return null;
  }
}
