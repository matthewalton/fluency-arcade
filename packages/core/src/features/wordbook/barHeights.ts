/** PROGRESS's bar heights, 0 to 1 of the chart, oldest week first (board Wb52Progress). */

/** Counts (SOLID ITEMS) as shares of the largest, from zero. */
export function countHeights(values: readonly number[]): number[] {
  const max = Math.max(0, ...values);

  return values.map((v) => (max > 0 ? v / max : 0));
}

/**
 * Percents (RIGHT ANSWERS) from a floor 10 points under the lowest week,
 * rounded down to tens and never under 0, so a few points' change shows as
 * the board draws it; the highest week fills the chart. A week with no
 * answers (null) is empty.
 */
export function shareHeights(values: readonly (number | null)[]): number[] {
  const shown = values.filter((v) => v !== null);

  if (shown.length === 0) {
    return values.map(() => 0);
  }

  const floor = Math.max(0, Math.floor((Math.min(...shown) - 10) / 10) * 10);
  const range = Math.max(...shown) - floor;

  return values.map((v) =>
    v === null || range <= 0 ? 0 : (v - floor) / range,
  );
}
