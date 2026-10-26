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

// Open Graph image for a bank's page, rendered from the live forecast.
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
          gap: 24,
          background: "#ffffff",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 20,
            fontSize: 36,
            letterSpacing: 6,
            color: "#71717a",
          }}
        >
          <FlagImage code={bank.flag} width={66} />
          {`NEXT ${bank.shortName.toUpperCase()} RATE DECISION`}
        </div>
        <div
          style={{
            fontSize: 180,
            fontWeight: 700,
            color: COLORS[d.implied.direction],
          }}
        >
          {d.implied.label}
        </div>
        <div style={{ display: "flex", fontSize: 36, color: "#71717a" }}>
          {`${bank.committee} meeting · ${d.meetingLabel}`}
        </div>
      </div>
    ),
    shareImageSize,
  );
}
