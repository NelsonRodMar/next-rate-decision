import type { CalendarMeeting } from "@/lib/calendars";
import { getBoeCalendar } from "@/lib/calendars/boe";
import { getFedCalendar } from "@/lib/calendars/fed";

export type BankId = "fed" | "boe";

export type Bank = {
  id: BankId;
  path: string; // page URL
  name: string; // "Federal Reserve"
  article: string; // "the", as in "the Federal Reserve is expected to…"
  shortName: string; // "Fed", as in "Next Fed Rate Decision"
  committee: string; // "FOMC"
  committeeName: string; // "Federal Open Market Committee"
  timeZone: string; // where the decision is announced
  timeZoneLabel: string; // shown after announcement times
  announcement: { hour: number; minute: number }; // local time on the decision day
  alongside: string; // completes "The decision is announced at … on …, <alongside>."
  keywords: string[];
  polymarket: {
    seriesSlug: string; // open decision markets
    history: Record<string, string>; // Gamma filter for resolved decision markets
    title: RegExp; // keeps decision markets out of other events under the same filter
  };
  calendar: () => Promise<CalendarMeeting[]>;
};

export const BANKS: Record<BankId, Bank> = {
  fed: {
    id: "fed",
    path: "/",
    name: "Federal Reserve",
    article: "the",
    shortName: "Fed",
    committee: "FOMC",
    committeeName: "Federal Open Market Committee",
    timeZone: "America/New_York",
    timeZoneLabel: "ET",
    announcement: { hour: 14, minute: 0 },
    alongside: "followed by the Fed Chair's press conference",
    keywords: ["next fed rate decision", "fed rate decision", "FOMC meeting", "fed interest rate"],
    polymarket: {
      seriesSlug: "fomc",
      history: { tag_slug: "fed-rates" },
      title: /^fed decision in/i,
    },
    calendar: getFedCalendar,
  },
  boe: {
    id: "boe",
    path: "/boe",
    name: "Bank of England",
    article: "the",
    shortName: "BoE",
    committee: "MPC",
    committeeName: "Monetary Policy Committee",
    timeZone: "Europe/London",
    timeZoneLabel: "UK time",
    announcement: { hour: 12, minute: 0 },
    alongside: "together with the Monetary Policy Summary and the minutes of the meeting",
    keywords: [
      "next bank of england rate decision",
      "boe rate decision",
      "MPC meeting",
      "bank rate",
    ],
    polymarket: {
      seriesSlug: "bank-of-england-decision",
      history: { series_slug: "bank-of-england-decision" },
      title: /^bank of england decision in/i,
    },
    calendar: getBoeCalendar,
  },
};

// Order of the header switcher.
export const BANK_LIST = [BANKS.fed, BANKS.boe];

// "The Federal Reserve", "The Bank of England".
export const subject = (bank: Bank) =>
  `${bank.article ? `${bank.article[0].toUpperCase()}${bank.article.slice(1)} ` : ""}${bank.name}`;
