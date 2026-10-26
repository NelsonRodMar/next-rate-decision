import { ImageResponse } from "next/og";
import { getNextFedDecision, type Direction } from "@/lib/polymarket";

export const alt = "Next Fed Rate Decision";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const COLORS: Record<Direction, string> = {
  cut: "#059669",
  hold: "#0284c7",
  hike: "#e11d48",
};

export default async function Image() {
  const d = await getNextFedDecision();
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
        <div style={{ fontSize: 36, letterSpacing: 6, color: "#71717a" }}>
          NEXT FED RATE DECISION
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
          {`FOMC meeting · ${d.meetingLabel}`}
        </div>
      </div>
    ),
    size,
  );
}
