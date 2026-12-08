/**
 * How the app draws pixel art: the size of one art pixel and the stepped,
 * never eased motion of sprite sheets and walks (CSS's `steps()` on the
 * web). Plain values and functions with no React; loadable by `node --test`.
 */

/** One art pixel of the sprites and the scene, in points: the sheets in `assets/brand/wordbies/` are drawn at this size. */
export const ART = 2;

/** Animated's timing eases by default; walks and sprite frames move evenly, their steps come from `heldRange`. */
export const LINEAR = (t: number) => t;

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

/**
 * An Animated interpolation over 0 to 1 that moves from `from` to `to` in
 * `steps` equal jumps, holding each until the next. The last step holds to
 * the end, never reaching `to`, so a sprite sheet's frames stop at its last.
 */
export const stepRange = (steps: number, from: number, to: number) =>
  heldRange(
    Array.from({ length: steps }, (_, i) => from + ((to - from) * i) / steps),
  );
