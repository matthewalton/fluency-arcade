/**
 * How the app draws a Wordbies run (round 53, `Wd53AApp`), with the web's
 * phone sizes (`wordbies.module.css` under 600px). Plain values and
 * functions with no React; loadable by `node --test`.
 */
import type { AppStateStatus } from "react-native";

/** One art pixel of the sprites and the scene, in points: the sheets in `assets/brand/wordbies/` are drawn at this size. */
export const ART = 2;

/** Stik's left edge in the scene, and where a walk ends: Stik's front. */
export const STIK_LEFT = 8;
export const STOP = STIK_LEFT + 30 * ART;

/** The scene's ground line, where Stik and the Wordbies stand. */
export const GROUND = 14 * ART;

/** One frame of each sheet, in points. */
export const WORDBIE_SIZE = { width: 32 * ART, height: 40 * ART };
export const STIK_SIZE = { width: 40 * ART, height: 44 * ART };

/** A word tag's type and edges. */
export const TAG = { font: 15, padY: 3, padX: 7, edge: 3, maxWidth: 112 };

/** One line of tag, edges and all. */
const TAG_HEIGHT = TAG.font * 1.15 + 2 * TAG.padY + 2 * TAG.edge;

/** A tag at level 0 sits this far above its Wordbie's feet; each level lifts it one tag and a small gap. */
export const TAG_BASE = WORDBIE_SIZE.height + 6;
export const TAG_LIFT = TAG_HEIGHT + 6;

/** Animated's timing eases by default; walks and sprite frames move evenly, their steps come from `stepRange`. */
export const LINEAR = (t: number) => t;

/** A walk's frames on the sprite sheet take this long each; the Wordbie steps forward once a frame. */
const WALK_FRAME_MS = 160;

/** The steps of a walk lasting `walkMs`: one a walk frame. */
export const walkSteps = (walkMs: number) => Math.round(walkMs / WALK_FRAME_MS);

/**
 * An Animated interpolation over 0 to 1 that moves from `from` to `to` in
 * `steps` equal jumps, holding each until the next (CSS's `steps()`): the
 * pixel style never eases. The last step holds to the end, never reaching
 * `to`, so a sprite sheet's frames stop at its last.
 */
export function stepRange(
  steps: number,
  from: number,
  to: number,
): { inputRange: number[]; outputRange: number[] } {
  const inputRange: number[] = [];
  const outputRange: number[] = [];

  for (let i = 0; i < steps; i++) {
    const value = from + ((to - from) * i) / steps;

    inputRange.push(i / steps, (i + 1) / steps);
    outputRange.push(value, value);
  }

  return { inputRange, outputRange };
}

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
