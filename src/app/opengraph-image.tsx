import { cacheLife } from "next/cache";
import { ImageResponse } from "next/og";
import { HEART_PATH } from "@/components/Brand";
import { GAME_NAME, RULES } from "@/config/game";
import { siteCopy } from "@/config/site";
import { SHARE_CARD } from "@/lib/seo";

/**
 * The share card for every page (link previews, Open Graph and Twitter/X):
 * the game's name over a row of pixel hearts and the tagline, on the dark
 * grid. Built from GAME_NAME at build time, so a rename redraws it.
 */
const copy = siteCopy();

export const alt = copy.cardAlt;
export const size = { width: SHARE_CARD.width, height: SHARE_CARD.height };
export const contentType = SHARE_CARD.type;

/** The page's colours (`--screen`, `--board`, `--player`, `--rival`, `--line` in globals.css); the card can't read CSS variables. */
const COLOURS = { screen: "#2a2440", board: "#fbf7fc", player: "#3dd6c0", rival: "#ff4d6d", line: "#d6c9dd" };
/** The grid line, as on the page body (16px squares there, 32px at card scale). */
const GRID = "rgba(255, 255, 255, 0.05)";
const NAME = GAME_NAME.toUpperCase();

/**
 * Pixelify Sans, the game's pixel font, from Google Fonts (ADR 0003), cut to
 * the card's letters. Without a browser user agent Google serves TrueType,
 * which is what `ImageResponse` reads. Cached, so the card is drawn once at
 * build time instead of on each request.
 */
async function pixelFont(text: string): Promise<ArrayBuffer> {
  "use cache";
  cacheLife("max");
  const css = await download(
    `https://fonts.googleapis.com/css2?family=Pixelify+Sans:wght@700&text=${encodeURIComponent(text)}`,
  ).then((r) => r.text());
  const url = /src: url\((.+?)\) format\('(?:opentype|truetype)'\)/.exec(css)?.[1];
  if (!url) throw new Error("Share card: no TrueType Pixelify Sans in the Google Fonts response");
  return download(url).then((r) => r.arrayBuffer());
}

/** A fetch that fails the build with a clear message when Google answers with an error. */
async function download(url: string): Promise<Response> {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`Share card: Pixelify Sans download failed (${r.status} from ${url})`);
  return r;
}

function Heart({ colour }: { colour: string }) {
  return (
    <svg width={84} height={72} viewBox="0 0 7 6" shapeRendering="crispEdges">
      <path fill={colour} d={HEART_PATH} />
      <rect x={1} y={1} width={1} height={1} fill="#fff" />
    </svg>
  );
}

export default async function Image() {
  const font = await pixelFont(NAME + copy.tagline);
  const hearts = Array.from({ length: RULES.startHearts });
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
        color: COLOURS.board,
      }}
    >
      <div style={{ fontSize: 136, letterSpacing: 10, textShadow: "10px 10px 0 #1a1530" }}>{NAME}</div>
      <div style={{ display: "flex", gap: 24 }}>
        {hearts.map((_, i) => (
          <Heart key={`p${i}`} colour={COLOURS.player} />
        ))}
        <div style={{ width: 72 }} />
        {hearts.map((_, i) => (
          <Heart key={`r${i}`} colour={COLOURS.rival} />
        ))}
      </div>
      <div style={{ display: "flex", maxWidth: 1080, fontSize: 40, color: COLOURS.line, textAlign: "center" }}>
        {copy.tagline}
      </div>
    </div>,
    { ...size, fonts: [{ name: "Pixelify Sans", data: font, weight: 700, style: "normal" }] },
  );
}
