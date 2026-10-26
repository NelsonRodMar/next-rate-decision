import type { MetadataRoute } from "next";
import { getNextFedDecision } from "@/lib/polymarket";
import { SITE_URL } from "@/lib/site";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const d = await getNextFedDecision();
  return [
    {
      url: SITE_URL,
      lastModified: d.updatedAt,
      changeFrequency: "hourly",
      priority: 1,
    },
  ];
}
