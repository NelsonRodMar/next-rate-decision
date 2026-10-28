import type { MetadataRoute } from "next";
import { getSettledMeetings } from "@/lib/accuracy";
import { BANK_LIST } from "@/lib/banks";
import { meetingKey, meetingUrl } from "@/lib/meeting-path";
import { SITE_URL } from "@/lib/site";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // Every decided meeting's page. The next meeting's page isn't listed: until the
  // decision it points search engines to the bank's page.
  const meetings = await Promise.all(
    BANK_LIST.map(async (bank) =>
      // A bank whose history can't be loaded is left out until the next refresh.
      (await getSettledMeetings(bank.id).catch(() => [])).map(({ meeting }) => ({
        url: meetingUrl(bank, meetingKey(bank, meeting.decidedAt)),
        lastModified: meeting.decidedAt,
        changeFrequency: "yearly" as const,
        priority: 0.5,
      })),
    ),
  );
  return [
    ...BANK_LIST.map((bank) => ({
      url: bank.path === "/" ? SITE_URL : `${SITE_URL}${bank.path}`,
      changeFrequency: "hourly" as const,
      priority: bank.path === "/" ? 1 : 0.9,
    })),
    // Two meetings in one month share a page; list it once.
    ...new Map(meetings.flat().map((entry) => [entry.url, entry])).values(),
    { url: `${SITE_URL}/privacy`, changeFrequency: "yearly", priority: 0.1 },
  ];
}
