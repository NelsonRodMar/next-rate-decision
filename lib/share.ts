import type { Meeting } from "@/lib/accuracy";
import type { Bank } from "@/lib/banks";
import { meetingKey, meetingUrl } from "@/lib/meeting-path";
import type { Decision } from "@/lib/polymarket";
import { X_HANDLE } from "@/lib/site";

export type ShareNetwork = "x" | "linkedin" | "telegram";

export type Share = {
  title: string;
  text: string; // e.g. "Next Fed rate decision: Hold expected at…"
  url: string;
  links: { network: ShareNetwork; name: string; href: string }[];
};

const withQuery = (base: string, params: Record<string, string>) =>
  `${base}?${new URLSearchParams(params)}`;

// What visitors share: the meeting's own page, with the forecast in the text. Its Open
// Graph image shows the same forecast, then the result, so old posts keep a matching
// preview after the bank's page has moved on to the next meeting.
export function shareLinks(bank: Bank, d: Decision): Share {
  return share(
    `Next ${bank.shortName} Rate Decision`,
    meetingUrl(bank, meetingKey(bank, d.announcementDate)),
    `Next ${bank.shortName} rate decision: ${d.implied.label} expected at the ${d.meetingLabel} ${bank.committee} meeting.`,
  );
}

// A decided meeting: "Fed rate decision at the Oct 27-28, 2026 FOMC meeting: Hold."
export function resultShareLinks(bank: Bank, m: Meeting): Share {
  return share(
    `${bank.shortName} Rate Decision, ${m.meetingLabel}`,
    meetingUrl(bank, meetingKey(bank, m.decidedAt)),
    `${bank.shortName} rate decision at the ${m.meetingLabel} ${bank.committee} meeting: ${m.label}.`,
  );
}

// Plain links only: no social network scripts load on the site.
function share(title: string, url: string, text: string): Share {
  return {
    title,
    text,
    url,
    links: [
      {
        network: "x",
        name: "X",
        href: withQuery("https://x.com/intent/post", { text, url, via: X_HANDLE }),
      },
      {
        network: "linkedin",
        name: "LinkedIn",
        // The composer with the post prefilled; the documented share-offsite link only
        // takes a URL and drops the text.
        href: withQuery("https://www.linkedin.com/feed/", {
          shareActive: "true",
          text: `${text} ${url}`,
        }),
      },
      {
        network: "telegram",
        name: "Telegram",
        href: withQuery("https://t.me/share/url", { url, text }),
      },
    ],
  };
}
