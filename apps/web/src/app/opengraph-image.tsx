import { readFile } from "node:fs/promises";
import { join } from "node:path";

import { cacheLife } from "next/cache";
import { ImageResponse } from "next/og";

import { siteCopy } from "@/config/site";
import { SHARE_CARD } from "@/lib/seo";

/**
 * The share card for every page (link previews, Open Graph and Twitter/X):
 * the hi-score bars logo (icon, wordmark and streak meter) over the tagline,
 * on the dark grid. The logo is public/brand/logo-card.png, the 92×34 art
 * scaled ×10 with nearest neighbour, as the card can't scale pixel art.
 */
const copy = await siteCopy();

export const alt = copy.cardAlt;
export const size = { width: SHARE_CARD.width, height: SHARE_CARD.height };
export const contentType = SHARE_CARD.type;

/** The page's colours (`--screen`, `--line` in globals.css); the card can't read CSS variables. */
const COLOURS = { screen: "#2a2440", line: "#d6c9dd" };
/** The grid line, as on the page body (16px squares there, 32px at card scale). */
const GRID = "rgba(255, 255, 255, 0.05)";
const LOGO = { width: 920, height: 340 };

/**
 * Pixelify Sans, the game's pixel font, from Google Fonts (ADR 0003), cut to
 * the card's letters. Without a browser user agent Google serves TrueType,
 * which is what `ImageResponse` reads. Cached, so the card is drawn once at
 * build time instead of on each request.
 */
async function pixelFont(text: string): Promise<ArrayBuffer> {
  "use cache";
  cacheLife("max");
  const sheet = await download(
    `https://fonts.googleapis.com/css2?family=Pixelify+Sans:wght@700&text=${encodeURIComponent(text)}`,
  );
  const css = await sheet.text();
  const url = /src: url\((.+?)\) format\('(?:opentype|truetype)'\)/.exec(
    css,
  )?.[1];

  if (!url) {
    throw new Error(
      "Share card: no TrueType Pixelify Sans in the Google Fonts response",
    );
  }

  const font = await download(url);

  return font.arrayBuffer();
}

/** A fetch that fails the build with a clear message when Google answers with an error. */
async function download(url: string): Promise<Response> {
  const r = await fetch(url);

  if (!r.ok) {
    throw new Error(
      `Share card: Pixelify Sans download failed (${r.status} from ${url})`,
    );
  }

  return r;
}

export default async function Image() {
  const font = await pixelFont(copy.tagline);
  const logo = await readFile(
    join(process.cwd(), "public/brand/logo-card.png"),
  );

  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: 48,
        backgroundColor: COLOURS.screen,
        backgroundImage: `linear-gradient(${GRID} 2px, transparent 2px), linear-gradient(90deg, ${GRID} 2px, transparent 2px)`,
        backgroundSize: "32px 32px",
        fontFamily: "Pixelify Sans",
      }}
    >
      <img
        src={`data:image/png;base64,${logo.toString("base64")}`}
        alt=""
        {...LOGO}
      />
      <div
        style={{
          display: "flex",
          maxWidth: 1080,
          fontSize: 40,
          color: COLOURS.line,
          textAlign: "center",
        }}
      >
        {copy.tagline}
      </div>
    </div>,
    {
      ...size,
      fonts: [
        { name: "Pixelify Sans", data: font, weight: 700, style: "normal" },
      ],
    },
  );
}
