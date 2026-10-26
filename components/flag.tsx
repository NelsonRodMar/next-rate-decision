import type { ReactNode } from "react";
import type { FlagCode } from "@/lib/banks";

// Simplified flags, legible at about 20px wide (3:2, the SVG viewBox crops the shapes).
const FLAGS: Record<FlagCode, ReactNode> = {
  us: (
    <>
      <rect width="30" height="20" fill="#fff" />
      {[0, 2, 4, 6, 8, 10, 12].map((i) => (
        <rect key={i} y={(i * 20) / 13} width="30" height={20 / 13} fill="#b22234" />
      ))}
      <rect width="13" height={(7 * 20) / 13} fill="#3c3b6e" />
      {[2.2, 5.4, 8.6, 11].flatMap((x) =>
        [2, 5, 8.4].map((y) => <circle key={`${x}-${y}`} cx={x} cy={y} r="0.7" fill="#fff" />),
      )}
    </>
  ),
  gb: (
    <>
      <rect width="30" height="20" fill="#012169" />
      <path d="M0 0 30 20M30 0 0 20" stroke="#fff" strokeWidth="4" />
      <path d="M0 0 30 20M30 0 0 20" stroke="#c8102e" strokeWidth="1.4" />
      <path d="M15 0v20M0 10h30" stroke="#fff" strokeWidth="6" />
      <path d="M15 0v20M0 10h30" stroke="#c8102e" strokeWidth="3.4" />
    </>
  ),
  eu: (
    <>
      <rect width="30" height="20" fill="#003399" />
      {Array.from({ length: 12 }, (_, i) => {
        const angle = (i * Math.PI) / 6;
        return (
          <circle
            key={i}
            cx={15 + 6 * Math.sin(angle)}
            cy={10 - 6 * Math.cos(angle)}
            r="0.9"
            fill="#ffcc00"
          />
        );
      })}
    </>
  ),
  au: (
    <>
      <rect width="30" height="20" fill="#012169" />
      {/* Union Jack in the canton */}
      <path d="M0 0 15 10M15 0 0 10" stroke="#fff" strokeWidth="2" />
      <path d="M0 0 15 10M15 0 0 10" stroke="#c8102e" strokeWidth="0.7" />
      <path d="M7.5 0v10M0 5h15" stroke="#fff" strokeWidth="3" />
      <path d="M7.5 0v10M0 5h15" stroke="#c8102e" strokeWidth="1.7" />
      {/* Commonwealth Star and Southern Cross */}
      <circle cx="7.5" cy="15" r="1.6" fill="#fff" />
      {[
        [22.5, 4],
        [19, 9],
        [26, 8.5],
        [22.5, 16],
        [24, 11.5],
      ].map(([cx, cy]) => (
        <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r={cx === 24 ? 0.6 : 1} fill="#fff" />
      ))}
    </>
  ),
  ca: (
    <>
      <rect width="30" height="20" fill="#fff" />
      <rect width="7.5" height="20" fill="#d80621" />
      <rect x="22.5" width="7.5" height="20" fill="#d80621" />
      {/* Simplified maple leaf */}
      <path
        d="M15 3.5 16.2 5.8 17.5 5.2 17 8.1 18.9 6.3 19.3 7.4 20.9 7.1 20.2 9 21 9.4 17.8 12 18.1 13.1 15.3 12.7 15.4 15.6 14.6 15.6 14.7 12.7 11.9 13.1 12.2 12 9 9.4 9.8 9 9.1 7.1 10.7 7.4 11.1 6.3 13 8.1 12.5 5.2 13.8 5.8Z"
        fill="#d80621"
      />
    </>
  ),
  jp: (
    <>
      <rect width="30" height="20" fill="#fff" />
      <circle cx="15" cy="10" r="6" fill="#bc002d" />
    </>
  ),
};

export function Flag({ code, className = "" }: { code: FlagCode; className?: string }) {
  return (
    <svg
      viewBox="0 0 30 20"
      aria-hidden
      className={`h-3.5 w-[21px] shrink-0 overflow-hidden rounded-[3px] ring-1 ring-black/10 dark:ring-white/15 ${className}`}
    >
      {FLAGS[code]}
    </svg>
  );
}

// The same flag for generated images (share images), styled inline rather than with
// classes, with a thin outline so white flags stand out on white.
export function FlagImage({ code, width }: { code: FlagCode; width: number }) {
  const height = (width * 2) / 3;
  return (
    <div
      style={{
        display: "flex",
        width: width + 4,
        height: height + 4,
        border: "2px solid #e4e4e7",
        borderRadius: 8,
        overflow: "hidden",
      }}
    >
      <svg viewBox="0 0 30 20" width={width} height={height}>
        {FLAGS[code]}
      </svg>
    </div>
  );
}
