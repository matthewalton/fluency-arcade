/**
 * How the app draws Stik's poses from his sheet
 * (`assets/brand/wordbies/stikSheet.png`, the web's `public/brand/stik/stik.png`
 * at two points an art pixel), with the web's timings (`stik.module.css`).
 * Plain values and functions with no React; loadable by `node --test`.
 */
import type { TapPose } from "@fluency-arcade/core/features/coach/stikTap";

import { ART } from "../wordbies/wordbiesLayout.ts";

/** The poses the app draws: idling, and every reaction a tap can play. */
export type StikPose = "idle" | TapPose;

/** A cell of the sheet: its column and row. */
type Cell = readonly [column: number, row: number];

/** One frame of the sheet, in points. */
export const STIK_SIZE = { width: 40 * ART, height: 44 * ART };

/**
 * A pose: the cells it plays in turn, each held an equal share of a loop of
 * `ms`, or played `once` over the reaction's length and then idling.
 */
type PoseArt =
  | { cells: readonly Cell[]; ms: number }
  | { cells: readonly Cell[]; once: true };

const row = (r: number, frames: number): Cell[] =>
  Array.from({ length: frames }, (_, c) => [c, r] as const);

/** The sheet has a row for idle, right and miss; the coach's poses are made from their frames (design round 33). */
export const STIK_ART: Record<StikPose, PoseArt> = {
  idle: { cells: row(0, 6), ms: 1140 },
  right: { cells: row(1, 8), once: true },
  miss: { cells: row(2, 8), once: true },
  wave: {
    cells: [
      [5, 1],
      [6, 1],
      [7, 1],
      [6, 1],
      [7, 1],
      [6, 1],
      [5, 1],
      [5, 1],
    ],
    ms: 1300,
  },
  shrug: {
    cells: [
      [0, 0],
      [1, 1],
      [1, 1],
      [1, 1],
      [1, 1],
      [0, 0],
      [0, 0],
      [0, 0],
    ],
    ms: 1900,
  },
  cheer: {
    cells: [
      [1, 1],
      [2, 1],
      [3, 1],
      [4, 1],
    ],
    ms: 560,
  },
  dizzy: {
    cells: [
      [1, 2],
      [3, 2],
    ],
    ms: 700,
  },
};

/** Cheer's hop: up six art pixels from 30% to 60% of each 1120 ms, in tenths of it. */
export const HOP = {
  ms: 1120,
  y: [0, 0, 0, -6, -6, -6, 0, 0, 0, 0],
} as const;

/** Dizzy's wobble about his feet, in degrees, and its loop. */
export const WOBBLE = { ms: 1400, deg: [-3, 3] } as const;

/** Dizzy's two stars circling his head: where one is in each quarter of 900 ms, in art pixels; the other runs half a loop ahead. */
export const ORBIT = {
  ms: 900,
  x: [-13, 0, 11, 0],
  y: [0, 2, 0, -3],
} as const;

/**
 * An Animated interpolation over 0 to 1 that holds each of `values` for an
 * equal share, jumping between them (CSS's `steps(1, end)` keyframes): the
 * pixel style never eases.
 */
export function heldRange(values: readonly number[]): {
  inputRange: number[];
  outputRange: number[];
} {
  const n = values.length;

  return {
    inputRange: values.flatMap((_, i) => [i / n, (i + 1) / n]),
    outputRange: values.flatMap((v) => [v, v]),
  };
}
