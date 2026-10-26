// Renders every logo asset from public/brand/logo.svg. Run with `npm run brand`.
import { readFile, writeFile } from "node:fs/promises";
import { createElement as h } from "react";
import { ImageResponse } from "next/og.js";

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

async function banner() {
  // 1500x500 fits X/Twitter; content stays centered so LinkedIn's crop keeps it.
  const semibold = await fetch(
    "https://cdn.jsdelivr.net/npm/geist@1.3.1/dist/fonts/geist-sans/Geist-SemiBold.ttf",
  ).then((r) => (r.ok ? r.arrayBuffer() : null), () => null);
  const res = new ImageResponse(
    h(
      "div",
      {
        style: {
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: 48,
          background: "#171717",
        },
      },
      h("img", { src: dataUri(square), width: 200, height: 200 }),
      h(
        "div",
        { style: { display: "flex", flexDirection: "column", gap: 12 } },
        h(
          "div",
          {
            style: {
              fontSize: 84,
              fontWeight: 600,
              letterSpacing: -2,
              color: "#fafaf9",
            },
          },
          "Next Rate Decision",
        ),
        h(
          "div",
          { style: { fontSize: 34, color: "#a1a1aa" } },
          "Where US rates are heading at the next FOMC meeting",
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
