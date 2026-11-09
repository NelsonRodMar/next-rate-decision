// Sends the X account's reminders by Telegram, to copy and post by hand. Run by
// .github/workflows/x-posts.yml, which GitHub may start hours late: posts are due over a
// window, and the ones already sent are kept in a Global Config store, so each goes out
// once. `npm run x-posts -- preview [date]` prints what would be due on a date, and
// `npm run x-posts -- test` sends a sample message.
import { fetchSettledMeetings, scoreMeeting, settledAt } from "@/lib/accuracy";
import { BANK_LIST } from "@/lib/banks";
import { fetchNextDecision } from "@/lib/polymarket";
import { SITE_URL } from "@/lib/site";
import {
  forecastPosts,
  readSent,
  resultPost,
  sendAll,
  sendTelegram,
  telegramMessage,
  writeSent,
  type SentStore,
  type XPost,
} from "@/lib/x-posts";

// A result is still news this long after its market settles.
const RESULT_WINDOW_MS = 4 * 86_400_000;
const message = (error: unknown) => (error instanceof Error ? error.message : String(error));

// What's due, and how many checks failed: a post could be missing because of those.
async function postsDue(now: Date) {
  const posts: XPost[] = [];
  let failures = 0;
  for (const bank of BANK_LIST) {
    // Only live data: a forecast can't go out from the saved copy, which may be days old.
    try {
      posts.push(...forecastPosts(bank, await fetchNextDecision(bank.id), now));
    } catch (error) {
      failures++;
      console.error(`${bank.id}: can't tell if a forecast post is due (${message(error)})`);
    }
    try {
      for (const settled of await fetchSettledMeetings(bank.id)) {
        const age = now.getTime() - settledAt(settled) * 1000;
        if (age >= 0 && age < RESULT_WINDOW_MS) posts.push(resultPost(bank, await scoreMeeting(settled)));
      }
    } catch (error) {
      failures++;
      console.error(`${bank.id}: can't tell if a result post is due (${message(error)})`);
    }
  }
  return { posts, failures };
}

function env(...names: string[]) {
  const values = names.map((name) => process.env[name]);
  const missing = names.filter((_, i) => !values[i]);
  if (missing.length) throw new Error(`Set ${missing.join(", ")}`);
  return values as string[];
}

async function send() {
  if (SITE_URL.includes("localhost")) throw new Error("Set NEXT_PUBLIC_SITE_URL: links would go to localhost");
  const [token, chatId] = env("TELEGRAM_BOT_TOKEN", "TELEGRAM_CHAT_ID");
  const [id, teamId, vercelToken] = env("GLOBAL_CONFIG_ID", "VERCEL_TEAM_ID", "VERCEL_TOKEN");
  const store: SentStore = { id, teamId, token: vercelToken };

  // Without the list, nothing is sent: better a late post than the same post twice.
  const sent = await readSent(store);
  const { posts, failures } = await postsDue(new Date());
  const due = posts.filter((post) => !sent.includes(post.key));
  const unsent = await sendAll(due, async (post) => {
    await sendTelegram(token, chatId, telegramMessage(post));
    sent.push(post.key);
    // Saved after each post, so a failure later on can't send it again.
    await writeSent(store, sent);
    console.log(`Sent ${post.key}`);
  });
  console.log(`${due.length - unsent} of ${due.length} posts sent (${posts.length - due.length} sent before).`);
  // Marks the run as failed, which GitHub reports by email.
  if (failures > 0 || unsent > 0) process.exitCode = 1;
}

async function preview(date?: string) {
  const { posts } = await postsDue(date ? new Date(date) : new Date());
  for (const post of posts) console.log(`\n--- ${post.title} (${post.key})\n${post.text}`);
  console.log(`\n${posts.length} posts due, before leaving out those already sent.`);
}

// Checks both connections: the store is read and saved back unchanged, then a sample message
// goes to Telegram.
async function test() {
  const [token, chatId] = env("TELEGRAM_BOT_TOKEN", "TELEGRAM_CHAT_ID");
  const [id, teamId, vercelToken] = env("GLOBAL_CONFIG_ID", "VERCEL_TEAM_ID", "VERCEL_TOKEN");
  const store: SentStore = { id, teamId, token: vercelToken };
  const sent = await readSent(store);
  await writeSent(store, sent);
  console.log(`Sent posts list read and saved: ${sent.length} posts.`);
  await sendTelegram(
    token,
    chatId,
    telegramMessage({
      title: "Test: Next Rate Decision",
      text: "Tap this block to copy it. Posts will arrive like this.",
    }),
  );
  console.log("Test message sent.");
}

const command = process.argv[2];
if (command === "send") await send();
else if (command === "preview") await preview(process.argv[3]);
else if (command === "test") await test();
else throw new Error(`Unknown command: ${command}`);
