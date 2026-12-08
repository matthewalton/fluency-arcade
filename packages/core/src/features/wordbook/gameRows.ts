import { WORDBOOK } from "../../config/game.ts";
import { type WhereLine, whereLines } from "./whereLines.ts";
import {
  type HistorySquare,
  historyStrip,
  type LoggedRound,
} from "./wordHistory.ts";

/**
 * One BY GAME row of an opened Wordbook row: a game and direction, its right
 * answers out of all, whether it trips the player up, and its answers among
 * the item's latest ones for its dot chart, oldest first.
 */
export type GameRow = WhereLine & { weak: boolean; strip: HistorySquare[] };

const sameWay = (
  a: Pick<LoggedRound, "minigame" | "direction">,
  b: Pick<LoggedRound, "minigame" | "direction">,
) => a.minigame === b.minigame && a.direction === b.direction;

/**
 * The item's BY GAME rows, most answers first: every game and direction it
 * was answered in (`whereLines`, whose weak spot trips the player up), each
 * with its own answers from the item's latest ones (`historyStrip`), so a way
 * not played lately keeps its row with an empty chart.
 */
export function gameRows(roundsNewestFirst: readonly LoggedRound[]): GameRow[] {
  const { lines, weak } = whereLines(roundsNewestFirst);
  const strip = historyStrip(roundsNewestFirst);

  return lines.map((line) => ({
    ...line,
    weak: line === weak,
    strip: strip.filter((s) => sameWay(s, line)),
  }));
}

/** A row's typical speed: the median time of its timed right answers; null with none. */
export function typicalMs(strip: readonly HistorySquare[]): number | null {
  const times = strip
    .flatMap((s) =>
      s.outcome === "correct" && s.answerMs !== null ? [s.answerMs] : [],
    )
    // `flatMap` makes a new array, so `sort` leaves the strip alone (React
    // Native's Hermes has no `toSorted`).
    .sort((a, b) => a - b);
  const mid = Math.floor(times.length / 2);
  const upper = times.at(mid);

  if (upper === undefined) {
    return null;
  }

  // An even count has no middle time: halfway between the two either side.
  return times.length % 2 === 1
    ? upper
    : ((times.at(mid - 1) ?? upper) + upper) / 2;
}

/** How high a right answer's dot sits on its chart, 0 (quickest) to 1 (slowest), clamped to the chart's range. */
export function answerHeight(ms: number): number {
  const { chartFastMs: fast, chartSlowMs: slow } = WORDBOOK;

  return Math.min(Math.max((ms - fast) / (slow - fast), 0), 1);
}
