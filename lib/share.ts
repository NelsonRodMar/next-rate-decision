import type { Bank } from "@/lib/banks";
import type { Decision } from "@/lib/polymarket";
import { SITE_URL, X_HANDLE } from "@/lib/site";

export type ShareNetwork = "x" | "linkedin" | "telegram";

export type Share = {
  title: string;
  text: string; // the current forecast, e.g. "Next Fed rate decision: Hold expected at…"
  url: string;
  links: { network: ShareNetwork; name: string; href: string }[];
};

const withQuery = (base: string, params: Record<string, string>) =>
  `${base}?${new URLSearchParams(params)}`;

// What visitors share: the bank's page with its current forecast in the text. The page's
// Open Graph image shows the same forecast, so the preview matches. Plain links only:
// no social network scripts load on the site.
export function shareLinks(bank: Bank, d: Decision): Share {
  const url = bank.path === "/" ? SITE_URL : `${SITE_URL}${bank.path}`;
  const title = `Next ${bank.shortName} Rate Decision`;
  const text = `Next ${bank.shortName} rate decision: ${d.implied.label} expected at the ${d.meetingLabel} ${bank.committee} meeting.`;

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
