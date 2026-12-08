/**
 * How Wordbies' word tags stack (#629): a tag close to a neighbour's sits a
 * level higher. Plain functions, the same in every app; relative imports
 * keep it loadable by `node --test`.
 */
import { WORDBIES } from "../../config/game.ts";
import type { Wordbie } from "./wordbies.ts";

/** When a Wordbie set off and how long its walk to Stik takes. */
type Walk = Pick<Wordbie, "spawnAt" | "walkMs">;

/** The share of its walk a Wordbie still has to go at `at`: 1 at the scene's right edge, 0 at Stik. */
const toGo = (w: Walk, at: number) => 1 - (at - w.spawnAt) / w.walkMs;

/**
 * Whether two Wordbies come close while both walk. Each walks at a steady
 * pace, so they are closest when the second sets off or when the first
 * arrives, unless one overtakes the other in between.
 */
function comeClose(a: Walk, b: Walk): boolean {
  const gaps = [
    Math.max(a.spawnAt, b.spawnAt),
    Math.min(a.spawnAt + a.walkMs, b.spawnAt + b.walkMs),
  ].map((at) => toGo(a, at) - toGo(b, at));
  const [first, last] = gaps;

  return (
    Math.sign(first) !== Math.sign(last) ||
    Math.min(...gaps.map(Math.abs)) < WORDBIES.tagNear
  );
}

/**
 * The tag level for a Wordbie setting off at `spawnAt`: the lowest that no
 * Wordbie it comes close to has, or the top one when all are taken. It keeps
 * it for its whole walk, so tags don't jump as others are knocked out.
 */
export function tagLevelAt(
  walking: readonly Wordbie[],
  spawnAt: number,
  walkMs: number,
): number {
  const taken = new Set(
    walking
      .filter((w) => comeClose(w, { spawnAt, walkMs }))
      .map((w) => w.tagLevel),
  );
  const free = Array.from({ length: WORDBIES.tagLevels }, (_, i) => i).find(
    (level) => !taken.has(level),
  );

  return free ?? WORDBIES.tagLevels - 1;
}
