/**
 * The mobile app's theme. Every value is copied from the web app, so the two
 * look alike; change them together.
 *
 * Source: `apps/web/src/app/globals.css` (`:root`, at its phone step:
 * `--s: 1`, `--px: 4px`), the tile colour from
 * `apps/web/src/components/nav.module.css`, the flame from
 * `apps/web/src/features/daily/daily.module.css`, the Wordbook's inks from
 * `apps/web/src/features/wordbook/wordbook.module.css`, and the fonts of
 * `apps/web/src/fonts/` (ADR 0003).
 */
export const colors = {
  ink: "#2a2440",
  screen: "#2a2440",
  board: "#fbf7fc",
  player: "#3dd6c0",
  rival: "#ff4d6d",
  accent: "#ffd23f",
  line: "#d6c9dd",
  playerInk: "#1e9c8a",
  rivalInk: "#e0284a",
  wrongInk: "#b8203f",
  muted: "#6b5f7d",
  /** The viewer's own row in a leaderboard's top 10. */
  playerPale: "#b8eee5",
  /** The rival's claimed pairs on a shared Matching pairs board. */
  rivalPale: "#ffc7d0",
  /** A tile to place or pair, lighter than the board it sits on. */
  white: "#fff",
  accentPale: "#fff1b8",
  wrongPale: "#fce1e7",
  track: "#efe6f2",
  strip: "#efe6f2",
  /** A language tile that isn't picked. */
  tile: "#332c4e",
  /** The dark grid's lines over the screen colour. */
  gridLine: "rgba(255, 255, 255, 0.05)",
  shadow: "#000",
  /** A loading skeleton's stand-in for a number on a coloured tile: ink at 12% (the board's PROGRESS counts). */
  skeletonInk: "rgba(42, 36, 64, 0.12)",
  /** The streak flame's orange (`daily.module.css`). */
  flame: "#ff8a3d",
  /** The Wordbook's second line of text on the board (also a leaderboard's labels and countdown, and LEADERBOARD on the Gauntlet card), and its good and bad stats (`wordbook.module.css`). */
  softInk: "#4a4060",
  goodInk: "#1f7a6c",
  badInk: "#a31f3a",
  /** The versus record on the dark grid: a lost match's text, and each recent match's edge (`area.module.css`). */
  recordLost: "#ff8fa3",
  recordEdge: "#4e4670",
  /** The night sky behind the Wordbies graveyard, and the ink of its paper tags (`--night`). */
  night: "#14101f",
} as const;

/**
 * Two fonts: Pixelify Sans for short game text, Jua for every target- or
 * base-language word and anything read as sentences. A letter Jua lacks is
 * drawn by the device's own font.
 */
export const fonts = {
  pixel: "PixelifySans_400Regular",
  pixelBold: "PixelifySans_700Bold",
  words: "Jua_400Regular",
} as const;

/** `--border`: every panel and control has a 4px edge. */
export const BORDER = 4;

/** `--px`: one pixel of a pixel heart. */
export const HEART_PX = 4;

/** The dark grid's cell. */
export const GRID_CELL = 16;

/** An unblurred offset shadow, the pixel style's only shadow. */
export const pixelShadow = (offset: number, color: string = colors.shadow) =>
  `${offset}px ${offset}px 0 ${color}`;
