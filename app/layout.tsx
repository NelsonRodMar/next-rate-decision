import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { SITE_NAME, SITE_URL } from "@/lib/site";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "Next Fed Rate Decision", template: `%s | ${SITE_NAME}` },
  description:
    "Market-implied outcome of the next US Federal Reserve (FOMC) interest rate decision, from Polymarket.",
  applicationName: SITE_NAME,
  keywords: [
    "next fed rate decision",
    "fed rate decision",
    "FOMC meeting",
    "fed interest rate",
    "rate cut",
    "rate hike",
    "Polymarket",
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
