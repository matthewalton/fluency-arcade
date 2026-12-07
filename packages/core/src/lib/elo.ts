/**
 * The Elo step: a rating after one result against a rival. Plain, so every
 * rating shares it: the Versus rating and challenge ratings now, Arena's
 * player rating next (#418).
 */

/**
 * `rating` after scoring `score` (1 a win, 0.5 a tie, 0 a loss) against a
 * rival rated `rival`, moved by up to `k`; a whole number.
 */
export function eloAfter(
  rating: number,
  rival: number,
  score: number,
  k: number,
): number {
  const expected = 1 / (1 + 10 ** ((rival - rating) / 400));

  return Math.round(rating + k * (score - expected));
}
