import { WORDBOOK } from "../../config/game.ts";
import type { LoggedRound } from "./wordHistory.ts";

/** One WHERE line: the item's right answers out of all in one game and direction. */
export type WhereLine = Pick<LoggedRound, "minigame" | "direction"> & {
  right: number;
  total: number;
};

/** WHERE: every game and direction, most answers first, and the weak spot among them if there is one. */
export type Where = { lines: WhereLine[]; weak: WhereLine | null };

/** Right rate in points (0 to 100). */
const rate = (l: WhereLine) => (100 * l.right) / l.total;

/**
 * The item's answers split by game and direction, most answers first (ties
 * keep the order the log first meets them in). The weak spot is the lowest
 * line at least `WORDBOOK.weakSpotGap` points below the best line, both with
 * `WORDBOOK.weakSpotAnswers` answers or more.
 */
export function whereLines(
  rounds: readonly Pick<LoggedRound, "minigame" | "direction" | "outcome">[],
): Where {
  const byWay = new Map<string, WhereLine>();

  for (const r of rounds) {
    const key = `${r.minigame}:${r.direction ?? ""}`;
    const line = byWay.get(key) ?? {
      minigame: r.minigame,
      direction: r.direction,
      right: 0,
      total: 0,
    };

    line.total += 1;
    line.right += r.outcome === "correct" ? 1 : 0;
    byWay.set(key, line);
  }

  const lines = [...byWay.values()].sort((a, b) => b.total - a.total);
  const counted = lines.filter((l) => l.total >= WORDBOOK.weakSpotAnswers);
  const best = Math.max(...counted.map(rate));
  const weak =
    counted
      .filter((l) => rate(l) <= best - WORDBOOK.weakSpotGap)
      .sort((a, b) => rate(a) - rate(b))
      .at(0) ?? null;

  return { lines, weak };
}
