import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { SHORT_NAME, SITE_NAME, SITE_URL } from "@/lib/site";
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
  title: { default: SITE_NAME, template: `%s | ${SITE_NAME}` },
  description:
    "Expected outcome of the next central bank interest rate decisions: the US Federal Reserve, the Bank of England, the European Central Bank, the Bank of Japan, the Reserve Bank of Australia and the Bank of Canada.",
  applicationName: SITE_NAME,
  keywords: ["next rate decision", "interest rate decision", "rate cut", "rate hike"],
  // Added to an iPhone's home screen, the site opens full screen like an app.
  appleWebApp: { capable: true, title: SHORT_NAME, statusBarStyle: "default" },
};

// The browser's bar matches the page background (see app/globals.css).
export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fafaf9" },
    { media: "(prefers-color-scheme: dark)", color: "#0a0a0a" },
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
