import type { MetadataRoute } from "next";
import { BANK_LIST } from "@/lib/banks";
import { SHORT_NAME, SITE_NAME } from "@/lib/site";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: SITE_NAME,
    short_name: SHORT_NAME,
    description: "Expected outcome of the next central bank interest rate decisions.",
    id: "/",
    start_url: "/",
    scope: "/",
    display: "standalone",
    categories: ["finance", "news"],
    background_color: "#171717",
    theme_color: "#fafaf9", // the page background, as in app/layout.tsx
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    // A long press on the installed app's icon (Android) opens a bank directly.
    shortcuts: BANK_LIST.map((bank) => ({
      name: bank.name,
      short_name: bank.shortName,
      url: bank.path,
      icons: [{ src: "/icon-192.png", sizes: "192x192", type: "image/png" }],
    })),
  };
}
