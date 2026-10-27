import { ImageResponse } from "next/og";
import { FlagImage } from "@/components/flag";
import { BANKS, type BankId } from "@/lib/banks";
import { getNextDecision, type Direction } from "@/lib/polymarket";

export const shareImageSize = { width: 1200, height: 630 };

const COLORS: Record<Direction, string> = {
  cut: "#059669",
  hold: "#0284c7",
  hike: "#e11d48",
};

// The meeting badge, in the page's badge colors (lib/theme.ts).
const BADGES: Record<Direction, { background: string; color: string }> = {
  cut: { background: "#d1fae5", color: "#047857" },
  hold: { background: "#e0f2fe", color: "#0369a1" },
  hike: { background: "#ffe4e6", color: "#be123c" },
};

// Social networks lay the site's name over the image's bottom-left corner (X does),
// so the content is centered a little higher, leaving the bottom ~170px empty.
const RAISE = 70;

// Open Graph image for a bank's page, rendered from the live forecast, in the page's
// order: meeting badge, bank, expected outcome.
export async function shareImage(bankId: BankId) {
  const bank = BANKS[bankId];
  const d = await getNextDecision(bankId);
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          paddingBottom: RAISE,
          background: "#ffffff",
        }}
      >
        <div
          style={{
            display: "flex",
            padding: "12px 32px",
            borderRadius: 999,
            fontSize: 38,
            fontWeight: 500,
            ...BADGES[d.implied.direction],
          }}
        >
          {`${bank.committee} meeting · ${d.meetingLabel}`}
        </div>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 20,
            marginTop: 40,
            fontSize: 36,
            letterSpacing: 6,
            color: "#71717a",
          }}
        >
          <FlagImage code={bank.flag} width={60} />
          {`NEXT ${bank.shortName.toUpperCase()} RATE DECISION`}
        </div>
        <div
          style={{
            display: "flex",
            marginTop: 8,
            fontSize: 170,
            fontWeight: 700,
            lineHeight: 1.1,
            color: COLORS[d.implied.direction],
          }}
        >
          {d.implied.label}
        </div>
      </div>
    ),
    shareImageSize,
  );
}
