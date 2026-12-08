import { WORDBOOK } from "../../config/game.ts";
import type { Direction, PromptKind, Reason } from "../../game/types.ts";
import { type GameFilter, inGame } from "./wordbookFilter.ts";

/** One round from an item's round log, with the game and direction of its duel. */
export type LoggedRound = {
  at: Date;
  /** The duel's minigame id: a minigame's, or `wordbies` or `arena` for those modes' duels. */
  minigame: string;
  /** The duel's direction; null for minigames without one. */
  direction: Direction | null;
  kind: PromptKind;
  outcome: Reason;
  /** Null for a round that wasn't timed (too slow, or before times were kept). */
  answerMs: number | null;
  given: string | null;
};

/** One answer on the HISTORY strip. */
export type HistorySquare = Pick<
  LoggedRound,
  "at" | "minigame" | "direction" | "outcome"
>;

/** The speed line: the latest right answers' average time against the ones before them. */
export type SpeedTrend = {
  trend: "faster" | "slower" | "steady";
  beforeMs: number;
  nowMs: number;
};

/** An opened row's HISTORY for one Game filter: its latest answers, oldest first, and its speed line (null with too few timed right answers). */
export type ItemHistory = { strip: HistorySquare[]; speed: SpeedTrend | null };

const inFilter = (r: LoggedRound, game: GameFilter) =>
  game === "all" || inGame(r.kind, game);

/** The item's latest answers in the game, oldest on the left. */
export function historyStrip(
  roundsNewestFirst: readonly LoggedRound[],
  game: GameFilter,
): HistorySquare[] {
  return roundsNewestFirst
    .filter((r) => inFilter(r, game))
    .slice(0, WORDBOOK.historyAnswers)
    .map(({ at, minigame, direction, outcome }) => ({
      at,
      minigame,
      direction,
      outcome,
    }))
    .reverse();
}

const average = (ms: readonly number[]) =>
  ms.reduce((sum, n) => sum + n, 0) / ms.length;

/**
 * Whether the item is getting faster in the game: the average time of its
 * latest right answers against as many right answers before them. Null until
 * it has twice `WORDBOOK.speedAnswers` timed right answers.
 */
export function speedTrend(
  roundsNewestFirst: readonly LoggedRound[],
  game: GameFilter,
): SpeedTrend | null {
  const n = WORDBOOK.speedAnswers;
  const times = roundsNewestFirst
    .filter((r) => inFilter(r, game) && r.outcome === "correct")
    .flatMap((r) => (r.answerMs === null ? [] : [r.answerMs]))
    .slice(0, 2 * n);

  if (times.length < 2 * n) {
    return null;
  }

  const nowMs = average(times.slice(0, n));
  const beforeMs = average(times.slice(n));
  const change = (nowMs - beforeMs) / beforeMs;
  const trend =
    change <= -WORDBOOK.speedChange
      ? "faster"
      : change >= WORDBOOK.speedChange
        ? "slower"
        : "steady";

  return { trend, beforeMs, nowMs };
}

/** HISTORY for every Game filter, so changing the filter shows it with no new read. */
export function historyByGame(
  roundsNewestFirst: readonly LoggedRound[],
): Record<GameFilter, ItemHistory> {
  const byGame = (game: GameFilter): ItemHistory => ({
    strip: historyStrip(roundsNewestFirst, game),
    speed: speedTrend(roundsNewestFirst, game),
  });

  return {
    all: byGame("all"),
    "word-strike": byGame("word-strike"),
    gap: byGame("gap"),
    match: byGame("match"),
    typing: byGame("typing"),
  };
}
