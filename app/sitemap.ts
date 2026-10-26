import type { MetadataRoute } from "next";
import { BANK_LIST } from "@/lib/banks";
import { SITE_URL } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  return BANK_LIST.map((bank) => ({
    url: bank.path === "/" ? SITE_URL : `${SITE_URL}${bank.path}`,
    changeFrequency: "hourly",
    priority: bank.path === "/" ? 1 : 0.9,
  }));
}
