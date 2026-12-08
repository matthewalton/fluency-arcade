/** The Progress page's chart scales (board Pg53DChart): each axis's ends, and bar heights between them. */

const shown = (values: readonly (number | null)[]) =>
  values.filter((v) => v !== null);

/** The axis top: the smallest multiple of `step` at or above the highest value, at least `step`. */
export function roundUp(values: readonly (number | null)[], step: number) {
  return Math.max(step, Math.ceil(Math.max(0, ...shown(values)) / step) * step);
}

/**
 * RIGHT ANSWERS' axis bottom, in points: 10 under the lowest share, rounded
 * down to tens and never under 0, so a few points' change shows; the top is 100%.
 */
export function rightLow(values: readonly (number | null)[]) {
  const s = shown(values);

  return s.length === 0
    ? 0
    : Math.max(0, Math.floor((Math.min(...s) - 10) / 10) * 10);
}

/** Each value's height between the axis ends `low` and `high`, 0 to 1; a missing value (no answers) is 0. */
export function barHeights(
  values: readonly (number | null)[],
  low: number,
  high: number,
) {
  return values.map((v) =>
    v === null || high <= low
      ? 0
      : Math.min(1, Math.max(0, (v - low) / (high - low))),
  );
}
