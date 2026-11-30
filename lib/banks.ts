import type { CalendarMeeting } from "@/lib/calendars";
import { getBocCalendar } from "@/lib/calendars/boc";
import { getBoeCalendar } from "@/lib/calendars/boe";
import { getBojCalendar } from "@/lib/calendars/boj";
import { getEcbCalendar } from "@/lib/calendars/ecb";
import { getFedCalendar } from "@/lib/calendars/fed";
import { getRbaCalendar } from "@/lib/calendars/rba";
import type { FlagCode } from "@/lib/flags";

export type BankId = "fed" | "boe" | "ecb" | "boj" | "rba" | "boc";

export type Bank = {
  id: BankId;
  path: string; // page URL
  name: string; // "Federal Reserve"
  article: string; // "the", as in "the Federal Reserve is expected to…"
  shortName: string; // "Fed", as in "Next Fed Rate Decision"
  flag: FlagCode;
  committee: string; // "FOMC", as in "FOMC meeting · October 27-28, 2026"
  // How people name its meetings when it isn't the committee: "Bank of England", as in
  // "When is the next Bank of England meeting?" and "Bank of England meeting dates".
  meetingName?: string;
  meetingPhrase: string; // completes "The next <meetingPhrase> is October 27-28, 2026."
  rateName: string; // completes "The Federal Reserve's <rateName> is 3.75% to 4.00%"
  rateShortName: string; // completes "the current <rateShortName>" in search results
  timeZone: string; // where the decision is announced
  timeZoneLabel: string; // shown after announcement times
  // Local time on the decision day; approximate when the bank sets no fixed time.
  announcement: { hour: number; minute: number; approximate?: boolean };
  alongside: string; // completes "The decision is announced at … on …, <alongside>."
  keywords: string[];
  faq?: { q: string; a: string }[]; // bank-specific questions, after the shared ones
  polymarket: {
    seriesSlug: string; // open decision markets
    history: Record<string, string>[]; // Gamma filters for resolved decision markets, merged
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
    flag: "us",
    committee: "FOMC",
    meetingPhrase: "Federal Open Market Committee (FOMC) meeting",
    rateName: "target range for the federal funds rate",
    rateShortName: "federal funds rate",
    timeZone: "America/New_York",
    timeZoneLabel: "ET",
    announcement: { hour: 14, minute: 0 },
    alongside: "followed by the Fed Chair's press conference",
    keywords: ["next fed rate decision", "fed rate decision", "FOMC meeting", "fed interest rate"],
    polymarket: {
      seriesSlug: "fomc",
      history: [
        { tag_slug: "fed-rates" },
        // Older than that tag. Polymarket's markets before March 2023 have no winner or no
        // prices left to read. The wider "fed" tag would add a duplicate of September 2026.
        ...[
          "march-2023",
          "may-2023",
          "june-2023",
          "july-2023",
          "september-2023",
          "november-2023",
          "december-2023",
          "january-2024",
          "march-2024",
        ].map((month) => ({ slug: `fed-interest-rates-${month}` })),
      ],
      // "Fed Interest Rates: May 2024" until November 2024, then "Fed decision in December?".
      title: /^fed (decision in|interest rates)/i,
    },
    calendar: getFedCalendar,
  },
  boe: {
    id: "boe",
    path: "/boe",
    name: "Bank of England",
    article: "the",
    shortName: "BoE",
    flag: "gb",
    committee: "MPC",
    // UK searches ask about "the next Bank of England meeting", rarely the MPC.
    meetingName: "Bank of England",
    meetingPhrase: "Monetary Policy Committee (MPC) meeting",
    rateName: "policy rate, Bank Rate,",
    rateShortName: "Bank Rate",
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
      history: [{ series_slug: "bank-of-england-decision" }],
      title: /^bank of england decision in/i,
    },
    calendar: getBoeCalendar,
  },
  ecb: {
    id: "ecb",
    path: "/ecb",
    name: "European Central Bank",
    article: "the",
    shortName: "ECB",
    flag: "eu",
    committee: "ECB",
    meetingPhrase: "monetary policy meeting of the ECB Governing Council",
    rateName: "deposit facility rate",
    rateShortName: "deposit facility rate",
    timeZone: "Europe/Berlin",
    timeZoneLabel: "Frankfurt time",
    announcement: { hour: 14, minute: 15 },
    alongside: "followed by the ECB President's press conference half an hour later",
    keywords: [
      "next ecb rate decision",
      "ecb rate decision",
      "ecb meeting",
      "ecb deposit rate",
    ],
    faq: [
      {
        q: "Which ECB interest rate does this forecast refer to?",
        a: "The deposit facility rate, the ECB's main policy rate. It is one of three key ECB rates, alongside the main refinancing operations rate and the marginal lending facility rate. The three usually move together, but not always: in September 2024 the ECB cut the deposit facility rate by 25 basis points and the other two by 60 basis points.",
      },
    ],
    polymarket: {
      seriesSlug: "ecb-interest-rates",
      // Older ECB markets sit in another series or are only tagged.
      history: [
        { series_slug: "ecb-interest-rates" },
        { series_slug: "ecb-rates" },
        { tag_slug: "ecb" },
        { tag_slug: "european-central-bank" },
      ],
      title: /^ecb interest rates:/i,
    },
    calendar: getEcbCalendar,
  },
  boj: {
    id: "boj",
    path: "/boj",
    name: "Bank of Japan",
    article: "the",
    shortName: "BoJ",
    flag: "jp",
    committee: "BoJ",
    meetingPhrase: "Bank of Japan Monetary Policy Meeting (MPM)",
    rateName: "short-term policy interest rate",
    rateShortName: "policy rate",
    timeZone: "Asia/Tokyo",
    timeZoneLabel: "Tokyo time",
    // The statement comes out when the meeting ends, usually around noon.
    announcement: { hour: 12, minute: 0, approximate: true },
    alongside: "followed by the Governor's press conference in the afternoon",
    keywords: [
      "next bank of japan rate decision",
      "boj rate decision",
      "boj meeting",
      "japan interest rate",
    ],
    faq: [
      {
        q: "Which Bank of Japan interest rate does this forecast refer to?",
        a: "The short-term policy interest rate, the Bank of Japan's target for the uncollateralized overnight call rate. The Bank of Japan sometimes moves it by less than 25 basis points; the forecast counts a move such as 10 or 15 basis points as 25 basis points.",
      },
    ],
    polymarket: {
      seriesSlug: "bank-of-japan",
      history: [{ series_slug: "bank-of-japan" }, { tag_slug: "boj" }],
      title: /^bank of japan decision in/i,
    },
    calendar: getBojCalendar,
  },
  rba: {
    id: "rba",
    path: "/rba",
    name: "Reserve Bank of Australia",
    article: "the",
    shortName: "RBA",
    flag: "au",
    committee: "RBA",
    meetingPhrase: "Reserve Bank of Australia Monetary Policy Board meeting",
    rateName: "cash rate target",
    rateShortName: "cash rate",
    timeZone: "Australia/Sydney",
    timeZoneLabel: "Sydney time",
    announcement: { hour: 14, minute: 30 },
    alongside: "followed by the Governor's press conference an hour later",
    keywords: [
      "next rba rate decision",
      "rba rate decision",
      "rba meeting",
      "australia cash rate",
    ],
    faq: [
      {
        q: "Which RBA interest rate does this forecast refer to?",
        a: "The cash rate target, the Reserve Bank of Australia's policy rate.",
      },
    ],
    polymarket: {
      seriesSlug: "reserve-bank-of-australia-decision",
      history: [{ series_slug: "reserve-bank-of-australia-decision" }, { tag_slug: "rba" }],
      title: /^reserve bank of australia decision in/i,
    },
    calendar: getRbaCalendar,
  },
  boc: {
    id: "boc",
    path: "/boc",
    name: "Bank of Canada",
    article: "the",
    shortName: "BoC",
    flag: "ca",
    committee: "BoC",
    meetingPhrase: "Bank of Canada interest rate announcement",
    rateName: "policy interest rate",
    rateShortName: "policy rate",
    timeZone: "America/Toronto",
    timeZoneLabel: "ET",
    announcement: { hour: 9, minute: 45 },
    alongside: "followed by the Governor's press conference 45 minutes later",
    keywords: [
      "next bank of canada rate decision",
      "boc rate decision",
      "bank of canada announcement",
      "canada overnight rate",
    ],
    faq: [
      {
        q: "Which Bank of Canada interest rate does this forecast refer to?",
        a: "The target for the overnight rate, the Bank of Canada's policy interest rate.",
      },
    ],
    polymarket: {
      seriesSlug: "bank-of-canada-decision",
      history: [
        { series_slug: "bank-of-canada-decision" },
        // These predate the series and are only tagged "canada".
        { slug: "bank-of-canada-decision-in-october" },
        { slug: "bank-of-canada-interest-rates-july-2025" },
      ],
      title: /^bank of canada (decision in|interest rates)/i,
    },
    calendar: getBocCalendar,
  },
};

// Order of the upcoming-decisions strip when dates tie.
export const BANK_LIST = [BANKS.fed, BANKS.boe, BANKS.ecb, BANKS.boj, BANKS.rba, BANKS.boc];

// "The Federal Reserve", "The Bank of England".
export const subject = (bank: Bank) =>
  `${bank.article ? `${bank.article[0].toUpperCase()}${bank.article.slice(1)} ` : ""}${bank.name}`;

// What people call its meetings: "Bank of England", as in "When is the next Bank of
// England meeting?". The committee's name, unless the bank says otherwise.
export const meetingName = (bank: Bank) => bank.meetingName ?? bank.committee;

// "at 2:00 p.m. ET", "at 12:00 p.m. UK time", "around 12:00 p.m. Tokyo time".
export const announcementTime = (bank: Bank) => {
  const { hour, minute, approximate } = bank.announcement;
  const clock = `${hour % 12 || 12}:${String(minute).padStart(2, "0")}`;
  return `${approximate ? "around" : "at"} ${clock} ${hour < 12 ? "a.m." : "p.m."} ${bank.timeZoneLabel}`;
};
