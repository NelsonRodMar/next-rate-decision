import { afterEach, describe, expect, it, vi } from "vitest";
import { BANK_LIST, BANKS } from "@/lib/banks";
import type { Decision, Direction } from "@/lib/polymarket";
import type { DecidedMeeting } from "@/lib/track-record";
import {
  forecastPosts,
  readSent,
  resultPost,
  sendAll,
  sendTelegram,
  telegramMessage,
  writeSent,
} from "@/lib/x-posts";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const decision = (label: string, direction: Direction, announcementDate = "2026-12-09T19:00:00.000Z") =>
  ({ announcementDate, implied: { label, direction, price: 0.8 } }) as Decision;

const hold = decision("Hold", "hold");
const keys = (now: string, d = hold, bank = BANKS.fed) =>
  forecastPosts(bank, d, new Date(now)).map((p) => p.key);

describe("forecastPosts", () => {
  it("has the decision-day reminder, saying when to post it", () => {
    const [post] = forecastPosts(BANKS.fed, hold, new Date("2026-12-08T23:17:00Z"));
    expect(post.key).toBe("fed-2026-12-day");
    expect(post.title).toBe("Fed: post Wed, Dec 9, in the morning");
    expect(post.text.split("\n\n")).toEqual([
      "Big day today 👀",
      "The Fed drops its rate decision at 2 PM ET 🏦",
      "Markets expect nothing to change 😴",
      "Check the decision before it happens for today's Fed meeting and 5 other central banks in one place 👇 https://www.nextratedecision.com/fed/2026-12",
    ]);
  });

  it("keeps the decision-day reminder due when the run starts hours late", () => {
    for (const now of ["2026-12-08T23:17:00Z", "2026-12-09T07:30:00Z", "2026-12-09T18:00:00Z"]) {
      expect(keys(now)).toEqual(["fed-2026-12-day"]);
    }
    expect(keys("2026-12-09T19:30:00Z")).toEqual([]); // after the decision
  });

  it("asks to post the evening before when the decision comes before 9 AM in Paris", () => {
    // Tokyo at noon on Dec 18 is 4 AM in Paris.
    const boj = decision("Hold", "hold", "2026-12-18T03:00:00.000Z");
    const [post] = forecastPosts(BANKS.boj, boj, new Date("2026-12-16T23:17:00Z"));
    expect(post.title).toBe("BoJ: post Thu, Dec 17, in the evening");
    expect(post.text).toContain("Big day tomorrow 👀");
    expect(post.text).toContain("around 12 PM Tokyo time");
    expect(post.text).toContain("tomorrow's BoJ meeting");
  });

  it("sends an evening reminder a night early, so it arrives before that evening", () => {
    // Sydney at 2:30 PM on Dec 8 is 4:30 AM in Paris: post on the evening of Dec 7.
    const rba = decision("Hold", "hold", "2026-12-08T03:30:00.000Z");
    // The run set for the night before Dec 7 (00:17 in Paris on Dec 7).
    expect(keys("2026-12-06T23:17:00Z", rba, BANKS.rba)).toContain("rba-2026-12-day");
    expect(forecastPosts(BANKS.rba, rba, new Date("2026-12-06T23:17:00Z")).find((p) => p.key === "rba-2026-12-day")?.title).toBe(
      "RBA: post Mon, Dec 7, in the evening",
    );
    // A morning one doesn't come up two nights before.
    expect(keys("2026-12-07T23:17:00Z")).toEqual(["fed-2026-12-week"]);
  });

  it("has the week-before reminder from 7 days out, counting the days if late", () => {
    const [week] = forecastPosts(BANKS.fed, hold, new Date("2026-12-02T07:00:00Z"));
    expect(week.key).toBe("fed-2026-12-week");
    expect(week.text).toContain("One week to go ⏳");
    expect(week.text).toContain("The Fed drops its rate decision on Dec 9 🏦");
    const [late] = forecastPosts(BANKS.fed, hold, new Date("2026-12-04T07:00:00Z"));
    expect(late.key).toBe("fed-2026-12-week");
    expect(late.text).toContain("5 days to go ⏳");
    expect(keys("2026-12-01T07:00:00Z")).toEqual([]);
  });

  it("says the expected move and its size", () => {
    const now = new Date("2026-12-09T07:00:00Z");
    const text = (label: string, direction: Direction) =>
      forecastPosts(BANKS.fed, decision(label, direction), now)[0].text;
    expect(text("Hike 25 bps", "hike")).toContain("Markets expect a 25 bps hike 📈");
    expect(text("Cut 50+ bps", "cut")).toContain("Markets expect a 50+ bps cut 📉");
    expect(text("Hike", "hike")).toContain("Markets expect a hike 📈");
  });

  it("shows minutes when there are some", () => {
    const ecb = decision("Hold", "hold", "2026-12-17T13:15:00.000Z");
    expect(forecastPosts(BANKS.ecb, ecb, new Date("2026-12-17T07:00:00Z"))[0].text).toContain(
      "at 2:15 PM Frankfurt time",
    );
  });

  it("never mentions money or prices, and fits on X for every bank", () => {
    for (const bank of BANK_LIST) {
      for (const now of ["2026-12-09T07:00:00Z", "2026-12-08T23:17:00Z", "2026-12-02T07:00:00Z"]) {
        for (const { text } of forecastPosts(bank, decision("Hike 50+ bps", "hike"), new Date(now))) {
          expect(text).not.toContain("$");
          expect(text.replace(/https:\S+/, "x".repeat(23)).length).toBeLessThanOrEqual(280);
        }
      }
    }
  });
});

describe("resultPost", () => {
  const meeting = (call: string | null, direction: Direction = "hike", winnerTitle = "25 bps increase") =>
    ({
      meeting: { decidedAt: "2026-11-05T12:00:00.000Z", label: "Hike 25 bps", direction },
      winnerTitle,
      calls: [null, call, null],
      prices: [null, 0.8, null],
      forecast: [null, call ? { label: call === "No change" ? "Hold" : "Hike 25 bps", direction } : null, null],
    }) as DecidedMeeting;

  it("says when we called it", () => {
    const post = resultPost(BANKS.boe, meeting("25 bps increase"));
    expect(post.key).toBe("boe-2026-11-result");
    expect(post.text).toBe(
      "As we predicted, the BoE is raising rates 🎯\n\nCheck out data for this meeting and for 5 other central banks in one place 👇 https://www.nextratedecision.com/boe/2026-11",
    );
  });

  it("says when we missed", () => {
    const { text } = resultPost(BANKS.boe, meeting("No change"));
    expect(text).toContain("We missed this one 😅");
    expect(text).toContain("We expected Hold a week before, but the BoE is raising rates.");
    expect(text).not.toContain("As we predicted");
  });

  it("claims nothing without a market a week before", () => {
    const { text } = resultPost(BANKS.boe, meeting(null));
    expect(text).toContain("The BoE is raising rates 🏦");
    expect(text).not.toContain("predicted");
  });

  it("words holds and cuts", () => {
    expect(resultPost(BANKS.boe, meeting("No change", "hold", "No change")).text).toContain(
      "As we predicted, the BoE is keeping rates unchanged 🎯",
    );
    expect(resultPost(BANKS.boe, meeting("25 bps increase", "cut")).text).toContain("the BoE is lowering rates");
  });
});

describe("the sent posts in Global Config", () => {
  const store = { id: "ecfg_1", teamId: "team_1", token: "SECRET" };

  it("reads the list, and an empty one before anything was sent", async () => {
    const fetchMock = vi.fn(async () => Response.json({ key: "x-posts-sent", value: ["fed-2026-12-day"] }));
    vi.stubGlobal("fetch", fetchMock);
    expect(await readSent(store)).toEqual(["fed-2026-12-day"]);
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://api.vercel.com/v1/global-config/ecfg_1/item/x-posts-sent?teamId=team_1");
    expect(init.headers).toMatchObject({ Authorization: "Bearer SECRET" });

    vi.stubGlobal("fetch", vi.fn(async () => new Response("", { status: 404 })));
    expect(await readSent(store)).toEqual([]);
    vi.stubGlobal("fetch", vi.fn(async () => new Response("", { status: 200 })));
    expect(await readSent(store)).toEqual([]);
  });

  it("fails when the list can't be read, so nothing is sent twice", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("Forbidden", { status: 403 })));
    await expect(readSent(store)).rejects.toThrow("Vercel responded 403");
  });

  it("saves the list with an upsert, keeping the most recent keys", async () => {
    const fetchMock = vi.fn(async () => Response.json({ status: "ok" }));
    vi.stubGlobal("fetch", fetchMock);
    await writeSent(store, Array.from({ length: 310 }, (_, i) => `k${i}`));
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://api.vercel.com/v1/global-config/ecfg_1/items?teamId=team_1");
    expect(init.method).toBe("PATCH");
    const [item] = JSON.parse(init.body as string).items;
    expect(item).toMatchObject({ operation: "upsert", key: "x-posts-sent" });
    expect(item.value).toHaveLength(300);
    expect(item.value.at(-1)).toBe("k309");
  });
});

describe("the first save to Global Config", () => {
  const store = { id: "ecfg_1", teamId: "team_1", token: "SECRET" };

  it("creates the item when the upsert says it doesn't exist", async () => {
    const operations: string[] = [];
    vi.stubGlobal("fetch", vi.fn(async (_: string, init: RequestInit) => {
      const operation = JSON.parse(init.body as string).items[0].operation;
      operations.push(operation);
      return operation === "upsert"
        ? Response.json({ error: { message: "Edge Config Item not found." } }, { status: 404 })
        : Response.json({ status: "ok" });
    }));
    await writeSent(store, ["k1"]);
    expect(operations).toEqual(["upsert", "create"]);
  });

  it("still fails on other errors", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("Forbidden", { status: 403 })));
    await expect(writeSent(store, ["k1"])).rejects.toThrow("Vercel responded 403");
  });
});

describe("sendAll", () => {
  const posts = ["Fed", "BoC", "ECB"].map((title) => ({ key: title, title, text: "" }));

  it("keeps sending after a failure, and counts it", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const sent: string[] = [];
    const failed = await sendAll(posts, async ({ title }) => {
      if (title === "Fed") throw new Error("429");
      sent.push(title);
    });
    expect(sent).toEqual(["BoC", "ECB"]);
    expect(failed).toBe(1);
  });

  it("counts nothing when everything is sent", async () => {
    expect(await sendAll(posts, async () => {})).toBe(0);
  });
});

describe("telegram", () => {
  it("puts the post in a block that copies with a tap, escaped for Telegram", () => {
    expect(telegramMessage({ title: "Fed & friends", text: "A <b> & C" })).toBe(
      "<b>Fed &amp; friends</b>\n\n<pre>A &lt;b&gt; &amp; C</pre>",
    );
  });

  it("sends to the chat as HTML, without a link preview", async () => {
    const fetchMock = vi.fn(async () => Response.json({ ok: true }));
    vi.stubGlobal("fetch", fetchMock);
    await sendTelegram("TOKEN", "42", "<b>Hi</b>");
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://api.telegram.org/botTOKEN/sendMessage");
    expect(JSON.parse(init.body as string)).toMatchObject({
      chat_id: "42",
      text: "<b>Hi</b>",
      parse_mode: "HTML",
      link_preview_options: { is_disabled: true },
    });
  });

  it("reports a failure without revealing the token", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("Forbidden", { status: 403 })));
    const error = await sendTelegram("SECRET", "42", "x").catch((e: Error) => e);
    expect(String(error)).toContain("Telegram responded 403");
    expect(String(error)).not.toContain("SECRET");
  });
});
