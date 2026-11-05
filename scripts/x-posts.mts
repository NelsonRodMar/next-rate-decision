// Sends the X account's reminders by Telegram, to copy and post by hand. Run once a day by
// .github/workflows/x-posts.yml. Nothing is stored: each post goes by the date, so it comes
// up once. `npm run x-posts -- preview [date]` prints what would be sent on a date, and
// `npm run x-posts -- test` sends a sample message.
import { fetchSettledMeetings, scoreMeeting, settledAt } from "@/lib/accuracy";
import { BANK_LIST } from "@/lib/banks";
import { fetchNextDecision } from "@/lib/polymarket";
import { SITE_URL } from "@/lib/site";
import { forecastPosts, resultPost, sendTelegram, telegramMessage, type XPost } from "@/lib/x-posts";

const DAY_MS = 86_400_000;
const message = (error: unknown) => (error instanceof Error ? error.message : String(error));

async function postsDue(now: Date) {
  const posts: XPost[] = [];
  for (const bank of BANK_LIST) {
    // Only live data: a forecast can't go out from the saved copy, which may be days old.
    try {
      posts.push(...forecastPosts(bank, await fetchNextDecision(bank.id), now));
    } catch (error) {
      console.warn(`${bank.id}: no forecast post, Polymarket didn't answer (${message(error)})`);
    }
    // Markets that settled since the last daily run.
    try {
      for (const settled of await fetchSettledMeetings(bank.id)) {
        const age = now.getTime() - settledAt(settled) * 1000;
        if (age >= 0 && age < DAY_MS) posts.push(resultPost(bank, await scoreMeeting(settled)));
      }
    } catch (error) {
      console.warn(`${bank.id}: no result post, Polymarket didn't answer (${message(error)})`);
    }
  }
  return posts;
}

function telegramKeys() {
  const { TELEGRAM_BOT_TOKEN: token, TELEGRAM_CHAT_ID: chatId } = process.env;
  if (!token || !chatId) throw new Error("Set TELEGRAM_BOT_TOKEN and TELEGRAM_CHAT_ID");
  return { token, chatId };
}

async function send() {
  if (SITE_URL.includes("localhost")) throw new Error("Set NEXT_PUBLIC_SITE_URL: links would go to localhost");
  const { token, chatId } = telegramKeys();
  const posts = await postsDue(new Date());
  for (const post of posts) {
    await sendTelegram(token, chatId, telegramMessage(post));
    console.log(`Sent ${post.title}`);
  }
  console.log(`${posts.length} posts sent.`);
}

async function preview(date?: string) {
  const posts = await postsDue(date ? new Date(date) : new Date());
  for (const post of posts) console.log(`\n--- ${post.title}\n${post.text}`);
  console.log(`\n${posts.length} posts due.`);
}

async function test() {
  const { token, chatId } = telegramKeys();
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
