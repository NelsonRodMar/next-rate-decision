import type { Bank } from "@/lib/banks";
import { meetingKey, meetingUrl } from "@/lib/meeting-path";
import type { Decision, Direction } from "@/lib/polymarket";
import { zonedParts } from "@/lib/time";
import { WEEK_BEFORE, type DecidedMeeting } from "@/lib/track-record";

// Reminders for the X account, sent by Telegram for the owner to copy and post by hand
// (scripts/x-posts.mts). They only talk about the rate decision, in the account's voice.
// GitHub can start the job hours late, so each post is due over a window and its title says
// when to post it; the posts already sent are kept in a Global Config store, so each goes
// out once.

const HOUR_MS = 3_600_000;
const DAY_MS = 24 * HOUR_MS;
const OTHER_BANKS = 5;
// The owner posts from here: a decision announced before 9 AM there is posted the evening before.
const OWNER_TIME_ZONE = "Europe/Paris";
// The decision-day post comes up once less than this is left. One to post the evening before
// comes up a night earlier, so it arrives before that evening.
const DAY_POST_WINDOW_MS = 36 * HOUR_MS;
const EVENING_POST_WINDOW_MS = 60 * HOUR_MS;

export type XPost = {
  key: string; // the same for a post however late it's sent, e.g. "fed-2026-12-day"
  title: string;
  text: string;
};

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

// When to post the decision-day reminder: that morning, or the evening before for a decision
// announced before 9 AM in the owner's time zone (the BoJ and the RBA).
function postingTime(iso: string) {
  const decision = new Date(iso);
  const { hour } = zonedParts(decision, OWNER_TIME_ZONE);
  const evening = hour < 9;
  const postDay = new Date(decision.getTime() - (evening ? DAY_MS : 0));
  const date = postDay.toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    timeZone: OWNER_TIME_ZONE,
  });
  return { evening, when: `post ${date}, in the ${evening ? "evening" : "morning"}` };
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

// The next meeting's reminders: from a week before, and on the eve of the decision.
export function forecastPosts(bank: Bank, d: Decision, now: Date): XPost[] {
  const { label, direction } = d.implied;
  const when = day(bank, d.announcementDate);
  const url = link(bank, d.announcementDate);
  const key = `${bank.id}-${meetingKey(bank, d.announcementDate)}`;
  const days = daysUntil(bank, d.announcementDate, now);
  const msLeft = new Date(d.announcementDate).getTime() - now.getTime();
  const others = `${OTHER_BANKS} other central banks in one place 👇 ${url}`;
  const posts: XPost[] = [];

  const { evening, when: postWhen } = postingTime(d.announcementDate);
  if (msLeft > 0 && msLeft <= (evening ? EVENING_POST_WINDOW_MS : DAY_POST_WINDOW_MS)) {
    const today = evening ? "tomorrow" : "today";
    posts.push({
      key: `${key}-day`,
      title: `${bank.shortName}: ${postWhen}`,
      text: [
        `Big day ${today} 👀`,
        `The ${bank.shortName} drops its rate decision ${announcementTime(bank)} 🏦`,
        expectation(label, direction),
        `Check the decision before it happens for ${today}'s ${bank.shortName} meeting and ${others}`,
      ].join("\n\n"),
    });
  }
  if (days >= 2 && days <= 7) {
    posts.push({
      key: `${key}-week`,
      title: `${bank.shortName}: ${days} days before, post when you like`,
      text: [
        days === 7 ? "One week to go ⏳" : `${days} days to go ⏳`,
        `The ${bank.shortName} drops its rate decision on ${when} 🏦`,
        expectation(label, direction),
        `Check the decision before it happens for this ${bank.shortName} meeting and ${others}`,
      ].join("\n\n"),
    });
  }
  return posts;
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
    key: `${bank.id}-${meetingKey(bank, decidedAt)}-result`,
    title: `${bank.shortName}: result, post when you like`,
    text: [
      ...opening,
      `Check out data for this meeting and for ${OTHER_BANKS} other central banks in one place 👇 ${link(bank, decidedAt)}`,
    ].join("\n\n"),
  };
}

const escapeHtml = (text: string) =>
  text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

// A title, then the post in a block that copies with a tap in Telegram.
export const telegramMessage = ({ title, text }: Pick<XPost, "title" | "text">) =>
  `<b>${escapeHtml(title)}</b>\n\n<pre>${escapeHtml(text)}</pre>`;

// Sends each post, whatever happens to the others. Returns how many failed.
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

// The posts already sent, as one item in a Global Config store, through Vercel's API: only
// this job reads or writes it, and the site never does.
const SENT_ITEM = "x-posts-sent";
const KEEP = 300; // about two years of posts; older ones can't come up again

export type SentStore = { id: string; teamId: string; token: string };

const storeUrl = ({ id, teamId }: SentStore, path: string) =>
  `https://api.vercel.com/v1/global-config/${id}${path}?teamId=${encodeURIComponent(teamId)}`;

async function vercel(store: SentStore, path: string, init?: { method: string; body: object }) {
  const res = await fetch(storeUrl(store, path), {
    method: init?.method,
    body: init && JSON.stringify(init.body),
    headers: { Authorization: `Bearer ${store.token}`, "Content-Type": "application/json" },
    signal: AbortSignal.timeout(10_000),
  });
  return res;
}

export async function readSent(store: SentStore): Promise<string[]> {
  const res = await vercel(store, `/item/${SENT_ITEM}`);
  if (res.status === 404) return []; // nothing sent yet
  const body = await res.text();
  if (!res.ok) throw new Error(`Vercel responded ${res.status} reading the sent posts: ${body}`);
  // Nothing sent yet can also come back as an empty answer.
  if (!body.trim()) return [];
  const { value } = JSON.parse(body) as { value?: unknown };
  return Array.isArray(value) ? value.filter((key): key is string => typeof key === "string") : [];
}

export async function writeSent(store: SentStore, keys: string[]) {
  const save = (operation: "upsert" | "create") =>
    vercel(store, "/items", {
      method: "PATCH",
      body: { items: [{ operation, key: SENT_ITEM, value: keys.slice(-KEEP) }] },
    });
  let res = await save("upsert");
  // The API answers an upsert of a missing item with a 404, so the first save creates it.
  if (res.status === 404) res = await save("create");
  if (!res.ok) throw new Error(`Vercel responded ${res.status} saving the sent posts: ${await res.text()}`);
}
