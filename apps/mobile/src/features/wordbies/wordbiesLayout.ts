/**
 * How the app draws a Wordbies run (round 53, `Wd53AApp`), with the web's
 * phone sizes (`wordbies.module.css` under 600px). Plain values and
 * functions with no React; loadable by `node --test`.
 */
import { graphemes } from "@fluency-arcade/core/features/wordbies/wordbiesHints";
import type { AppStateStatus } from "react-native";

import { ART } from "../../lib/pixelSteps.ts";

/** Stik's left edge in the scene, and where a walk ends: Stik's front. */
export const STIK_LEFT = 8;
export const STOP = STIK_LEFT + 30 * ART;

/** The scene's ground line, where Stik and the Wordbies stand. */
export const GROUND = 14 * ART;

/** One frame of the Wordbie sheet, in points. */
export const WORDBIE_SIZE = { width: 32 * ART, height: 40 * ART };

/** A word tag's type and edges. */
export const TAG = { font: 15, padY: 3, padX: 7, edge: 3, maxWidth: 112 };

/**
 * The answer line a tag fills in under its prompt from half its walk (#685):
 * a little smaller, letters spaced (`spacing`, in ems) so they read one by
 * one, and always one line, so a tag never grows past it: a long answer gets
 * smaller type (`hintFont`), never below `minFont`.
 */
export const HINT = {
  font: Math.round(TAG.font * 0.9),
  minFont: 8,
  lineHeight: Math.round(TAG.font * 0.9) + 1,
  spacing: 0.1,
};

/** The tag's room for a line, inside its padding and edges. */
const TAG_ROOM = TAG.maxWidth - 2 * (TAG.padX + TAG.edge);

/**
 * A letter's width in ems, from the words font (Jua): Latin letters and `_`
 * are about half an em, Hangul 0.87, and kana and hanzi, drawn by the
 * system's fallback font, a whole em. Rounded up so the estimate is wide.
 */
const ems = (grapheme: string) =>
  /\p{Script=Hangul}/u.test(grapheme)
    ? 0.9
    : /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u.test(grapheme)
      ? 1
      : 0.55;

/** How wide `masked` draws at `font`, its letter spacing included. */
export const hintWidth = (masked: string, font: number) =>
  graphemes(masked).reduce((w, g) => w + (ems(g) + HINT.spacing) * font, 0);

/** The type size `masked` fits the tag's line at: the full size, or smaller for a long answer. */
export const hintFont = (masked: string) =>
  Math.max(
    HINT.minFont,
    Math.min(HINT.font, Math.floor(TAG_ROOM / hintWidth(masked, 1))),
  );

/** A tag with a one-line prompt and its answer line, edges and all. */
const TAG_HEIGHT =
  TAG.font * 1.15 + HINT.lineHeight + 2 * TAG.padY + 2 * TAG.edge;

/** A tag at level 0 sits this far above its Wordbie's feet; each level lifts it one tag and a small gap. */
export const TAG_BASE = WORDBIE_SIZE.height + 6;
export const TAG_LIFT = TAG_HEIGHT + 6;

/** A walk's frames on the sprite sheet take this long each; the Wordbie steps forward once a frame. */
const WALK_FRAME_MS = 160;

/** The steps of a walk lasting `walkMs`: one a walk frame. */
export const walkSteps = (walkMs: number) => Math.round(walkMs / WALK_FRAME_MS);

/**
 * How far above its Wordbie's feet a tag at `level` sits, in a scene
 * `sceneHeight` tall: a level higher for each, so close neighbours' tags
 * don't cover each other. With the keyboard up the scene may have no room
 * above for that level, so it steps as far down over its own Wordbie
 * instead, staying in the scene and clear of its neighbour's tag.
 */
export function tagBottom(level: number, sceneHeight: number): number {
  const up = TAG_BASE + level * TAG_LIFT;
  // The highest a tag fits in the scene, its shadow included.
  const top = sceneHeight - GROUND - TAG_HEIGHT - 4;

  return up <= top ? up : TAG_BASE - level * TAG_LIFT;
}

/** The run's action when the app goes to the background (or a system sheet covers it) or comes back. */
export const runPauseAction = (status: AppStateStatus, at: number) =>
  ({ type: status === "active" ? "resume" : "pause", at }) as const;
