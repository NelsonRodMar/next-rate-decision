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
        <svg width={96} height={96} viewBox="0 0 64 64">
          <rect width="64" height="64" rx="15" fill="#171717" />
          <g fill="none" strokeLinecap="round" strokeWidth={5.5}>
            <path d="M28 27.8 49.5 17" stroke="#fb7185" />
            <path d="M28.5 32h21" stroke="#38bdf8" />
            <path d="M28 36.2 49.5 47" stroke="#34d399" />
          </g>
          <circle cx="19.5" cy="32" r="5.5" fill="none" stroke="#fafaf9" strokeWidth={4.5} />
        </svg>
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
