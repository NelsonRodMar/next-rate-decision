// Simplified flags as plain SVG shapes in a 30x20 viewBox, legible at about 20px wide.
// Data rather than JSX so scripts/generate-brand.mjs can draw them too: keep this file
// free of imports.

export type FlagCode = "us" | "gb" | "eu" | "jp" | "au" | "ca";

export type FlagShape = {
  tag: "rect" | "circle" | "path";
  attrs: Record<string, string | number>;
};

const rect = (attrs: FlagShape["attrs"]): FlagShape => ({ tag: "rect", attrs });
const circle = (attrs: FlagShape["attrs"]): FlagShape => ({ tag: "circle", attrs });
const path = (attrs: FlagShape["attrs"]): FlagShape => ({ tag: "path", attrs });

// The Union Jack, scaled to a box of the given size from the top-left corner.
const unionJack = (w: number, h: number, scale: number): FlagShape[] => [
  path({ d: `M0 0 ${w} ${h}M${w} 0 0 ${h}`, stroke: "#fff", strokeWidth: 4 * scale }),
  path({ d: `M0 0 ${w} ${h}M${w} 0 0 ${h}`, stroke: "#c8102e", strokeWidth: 1.4 * scale }),
  path({ d: `M${w / 2} 0v${h}M0 ${h / 2}h${w}`, stroke: "#fff", strokeWidth: 6 * scale }),
  path({ d: `M${w / 2} 0v${h}M0 ${h / 2}h${w}`, stroke: "#c8102e", strokeWidth: 3.4 * scale }),
];

export const FLAG_SHAPES: Record<FlagCode, FlagShape[]> = {
  us: [
    rect({ width: 30, height: 20, fill: "#fff" }),
    ...[0, 2, 4, 6, 8, 10, 12].map((i) =>
      rect({ y: (i * 20) / 13, width: 30, height: 20 / 13, fill: "#b22234" }),
    ),
    rect({ width: 13, height: (7 * 20) / 13, fill: "#3c3b6e" }),
    ...[2.2, 5.4, 8.6, 11].flatMap((cx) =>
      [2, 5, 8.4].map((cy) => circle({ cx, cy, r: 0.7, fill: "#fff" })),
    ),
  ],
  gb: [rect({ width: 30, height: 20, fill: "#012169" }), ...unionJack(30, 20, 1)],
  eu: [
    rect({ width: 30, height: 20, fill: "#003399" }),
    ...Array.from({ length: 12 }, (_, i) => {
      const angle = (i * Math.PI) / 6;
      return circle({
        cx: 15 + 6 * Math.sin(angle),
        cy: 10 - 6 * Math.cos(angle),
        r: 0.9,
        fill: "#ffcc00",
      });
    }),
  ],
  jp: [rect({ width: 30, height: 20, fill: "#fff" }), circle({ cx: 15, cy: 10, r: 6, fill: "#bc002d" })],
  au: [
    rect({ width: 30, height: 20, fill: "#012169" }),
    // Union Jack in the canton, then the Commonwealth Star and the Southern Cross.
    ...unionJack(15, 10, 0.5),
    circle({ cx: 7.5, cy: 15, r: 1.6, fill: "#fff" }),
    ...[
      [22.5, 4, 1],
      [19, 9, 1],
      [26, 8.5, 1],
      [22.5, 16, 1],
      [24, 11.5, 0.6],
    ].map(([cx, cy, r]) => circle({ cx, cy, r, fill: "#fff" })),
  ],
  ca: [
    rect({ width: 30, height: 20, fill: "#fff" }),
    rect({ width: 7.5, height: 20, fill: "#d80621" }),
    rect({ x: 22.5, width: 7.5, height: 20, fill: "#d80621" }),
    // Simplified maple leaf.
    path({
      d: "M15 3.5 16.2 5.8 17.5 5.2 17 8.1 18.9 6.3 19.3 7.4 20.9 7.1 20.2 9 21 9.4 17.8 12 18.1 13.1 15.3 12.7 15.4 15.6 14.6 15.6 14.7 12.7 11.9 13.1 12.2 12 9 9.4 9.8 9 9.1 7.1 10.7 7.4 11.1 6.3 13 8.1 12.5 5.2 13.8 5.8Z",
      fill: "#d80621",
    }),
  ],
};
