// Renders every logo asset from public/brand/logo.svg. Run with `npm run brand`.
import { readFile, writeFile } from "node:fs/promises";
import { createElement as h } from "react";
import { ImageResponse } from "next/og.js";
// Plain data, no imports: Node.js strips the types when loading it.
import { FLAG_SHAPES } from "../lib/flags.ts";

const root = new URL("../", import.meta.url);
const logo = await readFile(new URL("public/brand/logo.svg", root), "utf8");
// Full-bleed square for places that apply their own mask (iOS, Android, social avatars).
const square = logo.replace(/ rx="[\d.]+"/, "");

const dataUri = (svg) =>
  `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;

async function png(element, width, height = width) {
  const res = new ImageResponse(element, { width, height });
  return Buffer.from(await res.arrayBuffer());
}

const icon = (svg, size) =>
  png(h("img", { src: dataUri(svg), width: size, height: size }), size);

// ICO container holding PNG images (supported by every current browser).
function ico(images) {
  const header = Buffer.alloc(6 + 16 * images.length);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(images.length, 4);
  let offset = header.length;
  images.forEach(({ size, data }, i) => {
    const entry = 6 + 16 * i;
    header.writeUInt8(size % 256, entry);
    header.writeUInt8(size % 256, entry + 1);
    header.writeUInt16LE(1, entry + 4);
    header.writeUInt16LE(32, entry + 6);
    header.writeUInt32LE(data.length, entry + 8);
    header.writeUInt32LE(offset, entry + 12);
    offset += data.length;
  });
  return Buffer.concat([header, ...images.map((i) => i.data)]);
}

// One tilted outcome tile, as on the site: ↓ cut, = hold, ↑ hike.
const OUTCOMES = {
  cut: { from: "#10b981", to: "#0d9488", icon: "M12 5v14m0 0-6-6m6 6 6-6" },
  hold: { from: "#0ea5e9", to: "#4f46e5", icon: "M5 9h14M5 15h14" },
  hike: { from: "#f43f5e", to: "#f97316", icon: "M12 19V5m0 0-6 6m6-6 6 6" },
};
const tile = (outcome, { left, top, size, rotate }) =>
  h(
    "div",
    {
      style: {
        position: "absolute",
        left,
        top,
        width: size,
        height: size,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        borderRadius: size * 0.28,
        backgroundImage: `linear-gradient(135deg, ${OUTCOMES[outcome].from}, ${OUTCOMES[outcome].to})`,
        transform: `rotate(${rotate}deg)`,
        boxShadow: "0 18px 40px rgba(0,0,0,0.45)",
      },
    },
    h(
      "svg",
      { viewBox: "0 0 24 24", width: size * 0.5, height: size * 0.5, fill: "none" },
      h("path", {
        d: OUTCOMES[outcome].icon,
        stroke: "#fff",
        strokeWidth: 2.6,
        strokeLinecap: "round",
        strokeLinejoin: "round",
      }),
    ),
  );

const flag = (code) =>
  h(
    "div",
    {
      style: {
        display: "flex",
        borderRadius: 6,
        overflow: "hidden",
        border: "2px solid rgba(255,255,255,0.18)",
      },
    },
    h(
      "svg",
      { viewBox: "0 0 30 20", width: 51, height: 34 },
      ...FLAG_SHAPES[code].map(({ tag, attrs }, i) => h(tag, { key: i, ...attrs })),
    ),
  );

async function banner() {
  // 1500x500 for X/Twitter. The text sits in the middle band that X and LinkedIn keep
  // when cropping; the decorative tiles avoid the bottom-left corner, where X places
  // the profile picture.
  const semibold = await fetch(
    "https://cdn.jsdelivr.net/npm/geist@1.3.1/dist/fonts/geist-sans/Geist-SemiBold.ttf",
  ).then((r) => (r.ok ? r.arrayBuffer() : null), () => null);
  const res = new ImageResponse(
    h(
      "div",
      {
        style: {
          position: "relative",
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: 44,
          backgroundColor: "#171717",
          backgroundImage: [
            "radial-gradient(circle at 8% 15%, rgba(16,185,129,0.30), transparent 32%)",
            "radial-gradient(circle at 50% 110%, rgba(14,165,233,0.22), transparent 40%)",
            "radial-gradient(circle at 94% 70%, rgba(244,63,94,0.32), transparent 34%)",
          ].join(", "),
        },
      },
      tile("cut", { left: 70, top: 46, size: 96, rotate: -14 }),
      tile("hold", { left: 1318, top: 40, size: 82, rotate: 12 }),
      tile("hike", { left: 1262, top: 318, size: 112, rotate: -9 }),
      h(
        "div",
        {
          style: {
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 18,
            textAlign: "center",
          },
        },
        h(
          "div",
          { style: { fontSize: 24, letterSpacing: 6, color: "#fafaf9", opacity: 0.65 } },
          "CUT, HOLD OR HIKE?",
        ),
        h(
          "div",
          {
            style: {
              fontSize: 52,
              fontWeight: 600,
              letterSpacing: -1,
              lineHeight: 1.15,
              color: "#fafaf9",
              maxWidth: 1040,
            },
          },
          "See where interest rates are heading at the next central bank meetings.",
        ),
        h(
          "div",
          { style: { display: "flex", gap: 14, marginTop: 6 } },
          ...["us", "gb", "eu", "jp", "au", "ca"].map(flag),
        ),
      ),
    ),
    {
      width: 1500,
      height: 500,
      fonts: semibold
        ? [{ name: "Geist", data: semibold, weight: 600, style: "normal" }]
        : undefined,
    },
  );
  return Buffer.from(await res.arrayBuffer());
}

const outputs = {
  "app/icon.svg": logo,
  "app/favicon.ico": ico(
    await Promise.all(
      [16, 32, 48].map(async (size) => ({ size, data: await icon(logo, size) })),
    ),
  ),
  "app/apple-icon.png": await icon(square, 180),
  "public/icon-192.png": await icon(square, 192),
  "public/icon-512.png": await icon(square, 512),
  "public/brand/avatar.png": await icon(square, 400),
  "public/brand/banner.png": await banner(),
};

for (const [path, data] of Object.entries(outputs)) {
  await writeFile(new URL(path, root), data);
  console.log(`wrote ${path}`);
}
