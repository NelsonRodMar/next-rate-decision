import { ImageResponse } from "next/og";
import { FlagImage } from "@/components/flag";
import type { Meeting } from "@/lib/accuracy";
import { BANKS, type BankId } from "@/lib/banks";
import type { FlagCode } from "@/lib/flags";
import { monthLabel } from "@/lib/meeting-path";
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
  return card({
    badge: `${bank.committee} meeting · ${d.meetingLabel}`,
    flag: bank.flag,
    title: `NEXT ${bank.shortName.toUpperCase()} RATE DECISION`,
    outcome: d.implied,
  });
}

// A decided meeting: the result, and whether our forecast the day before called it.
export function resultImage(
  bankId: BankId,
  m: Meeting,
  forecast: { label: string; direction: Direction } | null,
) {
  const bank = BANKS[bankId];
  return card({
    badge: `${bank.committee} meeting · ${m.meetingLabel}`,
    flag: bank.flag,
    title: `${bank.shortName.toUpperCase()} RATE DECISION`,
    outcome: m,
    forecast: forecast && { label: forecast.label, correct: forecast.label === m.label },
  });
}

// Decided, but not settled yet: no outcome to show, and never the next meeting's.
export function pendingImage(bankId: BankId, key: string) {
  const bank = BANKS[bankId];
  return card({
    badge: `${bank.committee} meeting · ${monthLabel(key)}`,
    flag: bank.flag,
    title: `${bank.shortName.toUpperCase()} RATE DECISION`,
    outcome: { label: "Decided", direction: "hold" },
  });
}

function card({
  badge,
  flag,
  title,
  outcome,
  forecast,
}: {
  badge: string;
  flag: FlagCode;
  title: string;
  outcome: { label: string; direction: Direction };
  forecast?: { label: string; correct: boolean } | null;
}) {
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
            ...BADGES[outcome.direction],
          }}
        >
          {badge}
        </div>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 20,
            marginTop: forecast ? 28 : 40,
            fontSize: 36,
            letterSpacing: 6,
            color: "#71717a",
          }}
        >
          <FlagImage code={flag} width={60} />
          {title}
        </div>
        <div
          style={{
            display: "flex",
            marginTop: forecast ? 0 : 8,
            fontSize: forecast ? 150 : 170,
            fontWeight: 700,
            lineHeight: 1.1,
            color: COLORS[outcome.direction],
          }}
        >
          {outcome.label}
        </div>
        {forecast && (
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 14,
              fontSize: 40,
              fontWeight: 500,
              color: "#52525b",
            }}
          >
            {/* A check or a cross: the default font has no such symbols. */}
            <svg
              width={44}
              height={44}
              viewBox="0 0 24 24"
              fill="none"
              stroke={forecast.correct ? "#059669" : "#e11d48"}
              strokeWidth={3}
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d={forecast.correct ? "M20 6 9 17l-5-5" : "M18 6 6 18M6 6l12 12"} />
            </svg>
            {`We predicted ${forecast.label}`}
          </div>
        )}
      </div>
    ),
    shareImageSize,
  );
}
