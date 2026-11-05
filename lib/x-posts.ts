import type { Bank } from "@/lib/banks";
import { meetingKey, meetingUrl } from "@/lib/meeting-path";
import type { Decision, Direction } from "@/lib/polymarket";
import { zonedParts } from "@/lib/time";
import { WEEK_BEFORE, type DecidedMeeting } from "@/lib/track-record";

// Reminders for the X account, sent by Telegram for the owner to copy and post by hand
// (scripts/x-posts.mts). They only talk about the rate decision, in the account's voice.

const DAY_MS = 86_400_000;
const OTHER_BANKS = 5;

export type XPost = { title: string; text: string };

const day = (bank: Bank, iso: string) =>
  new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: bank.timeZone });

// Calendar days from now to a moment, in the bank's time zone.
function daysUntil(bank: Bank, iso: string, now: Date) {
  const midnight = (date: Date) => {
    const { year, month, day: d } = zonedParts(date, bank.timeZone);
    return Date.UTC(year, month - 1, d);
  };
  return Math.round((midnight(new Date(iso)) - midnight(now)) / DAY_MS);
}

// "2 PM ET", "2:15 PM Frankfurt time", "around 12 PM Tokyo time".
function announcementTime({ announcement: { hour, minute, approximate }, timeZoneLabel }: Bank) {
  const clock = `${hour % 12 || 12}${minute ? `:${String(minute).padStart(2, "0")}` : ""} ${hour < 12 ? "AM" : "PM"}`;
  return `${approximate ? "around" : "at"} ${clock} ${timeZoneLabel}`;
}

const NOUNS: Record<Direction, string> = { cut: "cut", hold: "hold", hike: "hike" };

// "25 bps hike", "cut": the size, when the market asks about it.
function move(label: string, direction: Direction) {
  const size = label.match(/\d+\+? bps/)?.[0];
  return size ? `${size} ${NOUNS[direction]}` : NOUNS[direction];
}

function expectation(label: string, direction: Direction) {
  if (direction === "hold") return "Markets expect nothing to change 😴";
  return `Markets expect a ${move(label, direction)} ${direction === "hike" ? "📈" : "📉"}`;
}

const link = (bank: Bank, iso: string) => meetingUrl(bank, meetingKey(bank, iso));

// The next meeting's reminders: a week before, and the morning of the decision, or the
// morning before for banks that announce before that morning's run. Each comes up once
// from a job running once a day.
export function forecastPosts(bank: Bank, d: Decision, now: Date): XPost[] {
  const { label, direction } = d.implied;
  const when = day(bank, d.announcementDate);
  const url = link(bank, d.announcementDate);
  const days = daysUntil(bank, d.announcementDate, now);
  const msLeft = new Date(d.announcementDate).getTime() - now.getTime();
  const others = `${OTHER_BANKS} other central banks in one place 👇 ${url}`;

  if (msLeft > 0 && msLeft <= DAY_MS) {
    const today = days === 0;
    return [
      {
        title: `${bank.shortName}: decision ${today ? "today" : "tomorrow"}`,
        text: [
          `Big day ${today ? "today" : "tomorrow"} 👀`,
          `The ${bank.shortName} drops its rate decision ${announcementTime(bank)} 🏦`,
          expectation(label, direction),
          `Check the decision before it happens for ${today ? "today's" : "tomorrow's"} ${bank.shortName} meeting and ${others}`,
        ].join("\n\n"),
      },
    ];
  }
  if (days === 7) {
    return [
      {
        title: `${bank.shortName}: one week to go`,
        text: [
          "One week to go ⏳",
          `The ${bank.shortName} drops its rate decision on ${when} 🏦`,
          expectation(label, direction),
          `Check the decision before it happens for this ${bank.shortName} meeting and ${others}`,
        ].join("\n\n"),
      },
    ];
  }
  return [];
}

const ACTIONS: Record<Direction, string> = {
  cut: "lowering rates",
  hold: "keeping rates unchanged",
  hike: "raising rates",
};

// A settled meeting's result, with our forecast a week before, right or wrong.
export function resultPost(bank: Bank, m: DecidedMeeting): XPost {
  const { decidedAt, direction } = m.meeting;
  const action = `the ${bank.shortName} is ${ACTIONS[direction]}`;
  const call = m.forecast[WEEK_BEFORE]?.label;
  const right = m.calls[WEEK_BEFORE] === m.winnerTitle;
  const opening = !call
    ? [`The ${bank.shortName} is ${ACTIONS[direction]} 🏦`]
    : right
      ? [`As we predicted, ${action} 🎯`]
      : ["We missed this one 😅", `We expected ${call} a week before, but ${action}.`];

  return {
    title: `${bank.shortName}: result`,
    text: [
      ...opening,
      `Check out data for this meeting and for ${OTHER_BANKS} other central banks in one place 👇 ${link(bank, decidedAt)}`,
    ].join("\n\n"),
  };
}

const escapeHtml = (text: string) =>
  text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

// A title, then the post in a block that copies with a tap in Telegram.
export const telegramMessage = ({ title, text }: XPost) =>
  `<b>${escapeHtml(title)}</b>\n\n<pre>${escapeHtml(text)}</pre>`;

// Sends each post, whatever happens to the others, as a post missed today never comes back.
// Returns how many failed.
export async function sendAll(posts: XPost[], send: (post: XPost) => Promise<void>) {
  let failed = 0;
  for (const post of posts) {
    try {
      await send(post);
    } catch (error) {
      failed++;
      console.error(`${post.title}: not sent (${error instanceof Error ? error.message : error})`);
    }
  }
  return failed;
}

export async function sendTelegram(token: string, chatId: string, html: string) {
  const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      chat_id: chatId,
      text: html,
      parse_mode: "HTML",
      link_preview_options: { is_disabled: true },
    }),
    signal: AbortSignal.timeout(10_000),
  });
  // The token is part of the URL, so only the status and Telegram's answer are reported.
  if (!res.ok) throw new Error(`Telegram responded ${res.status}: ${await res.text()}`);
}
