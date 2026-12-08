/**
 * The Progress page's breakdown table (#605): the charts' figures for each
 * game, difficulty or prompt kind, worked out on read with the same series
 * as the page's charts (`progressSeries`); nothing is stored.
 */
import { DIFFICULTIES, MAX_TIER } from "../../config/game.ts";
import type { TimedAnswerRow } from "../../game/fsrs/dueCards.ts";
import type { RoundMinigameId } from "../../game/minigames/shared/ids.ts";
import type { Difficulty } from "../../game/types.ts";
import type { Label } from "../wordbook/itemLabel.ts";
import {
  FOCUS_KINDS,
  type FocusKind,
  focusKindOf,
} from "../wordbook/weakSpot.ts";
import { labelTimeline } from "../wordbook/wordbookLabels.ts";
import {
  type ProgressSeries,
  progressSeries,
  type ProgressWindow,
  weekChange,
} from "./progressSeries.ts";

/** A round with the minigame it was played in (a duel's, or an Arena challenge's). */
export type GameAnswerRow = TimedAnswerRow & { game: string };

/** The table's switch: GAME first. */
export const BREAKDOWNS = ["game", "difficulty", "prompt"] as const;
export type Breakdown = (typeof BREAKDOWNS)[number];

/** The GAME rows, in the Single player area's order; Typing race never counts. */
export const BREAKDOWN_GAMES = [
  "word-strike",
  "gap-guard",
  "multiple-choice",
  "listening",
  "sentence-building",
  "matching-pairs",
] as const satisfies readonly RoundMinigameId[];
type BreakdownGame = (typeof BREAKDOWN_GAMES)[number];

/** Which row: a game, a difficulty (the item's tier) or a prompt kind as players see it. */
export type RowKey =
  | { by: "game"; key: BreakdownGame }
  | { by: "difficulty"; key: Difficulty }
  | { by: "prompt"; key: FocusKind };

/** One row of the table. */
export type BreakdownRow = RowKey & {
  /** Null when never played: NOT PLAYED YET. */
  series: ProgressSeries | null;
  /** This week's changes; null in the row's first week, or never played. */
  week: ReturnType<typeof weekChange> | null;
};

type LabelsAt = (at: Date) => ReadonlyMap<string, Label>;

/** Only the labels of the items `keep` says. */
const only =
  (labelsAt: LabelsAt, keep: (itemId: string, at: Date) => boolean): LabelsAt =>
  (at) =>
    new Map([...labelsAt(at)].filter(([id]) => keep(id, at)));

/** A row from its rounds and its items' labels at any moment. */
function rowOf(
  key: RowKey,
  rows: readonly TimedAnswerRow[],
  labelsAt: LabelsAt,
  window: ProgressWindow,
  now: Date,
): BreakdownRow {
  const series = progressSeries(rows, labelsAt, window, now);

  return {
    ...key,
    series: series.since ? series : null,
    week: series.firstWeek ? null : weekChange(rows, labelsAt, now),
  };
}

/** A game's rows: an item counts, by its label from every game, from its first round in the game. */
function gameRow(
  game: BreakdownGame,
  rows: readonly GameAnswerRow[],
  labelsAt: LabelsAt,
) {
  const mine = rows.filter((r) => r.game === game);
  const firstAt = new Map<string, number>();

  for (const r of mine) {
    firstAt.set(
      r.itemId,
      Math.min(r.at.getTime(), firstAt.get(r.itemId) ?? Infinity),
    );
  }

  return {
    rows: mine,
    labelsAt: only(
      labelsAt,
      (id, at) => (firstAt.get(id) ?? Infinity) <= at.getTime(),
    ),
  };
}

/**
 * Each card's label, one card counted as one item would be: keyed by prompt
 * kind and item, so an item SOLID one way and not another counts once.
 */
function cardLabels(rows: readonly TimedAnswerRow[]): LabelsAt {
  const byKind = [...Map.groupBy(rows, (r) => r.promptKind)].map(
    ([kind, answers]) => [kind, labelTimeline(answers)] as const,
  );

  return (at) =>
    new Map(
      byKind.flatMap(([kind, labels]) =>
        [...labels(at)].map(([id, label]) => [`${kind}:${id}`, label] as const),
      ),
    );
}

/** The table's rows for `by`, in order, every one always shown. */
export function rowKeys(by: Breakdown): RowKey[] {
  switch (by) {
    case "game":
      return BREAKDOWN_GAMES.map((key) => ({ by, key }));
    case "difficulty":
      return DIFFICULTIES.map((key) => ({ by, key }));
    case "prompt":
      return FOCUS_KINDS.map((key) => ({ by, key }));
  }
}

/** The table's rows for `by`, every one present, from an account's rounds in one pack. */
export function breakdownRows(
  by: Breakdown,
  rows: readonly GameAnswerRow[],
  tierOf: (itemId: string) => number | undefined,
  window: ProgressWindow,
  now: Date,
): BreakdownRow[] {
  const labelsAt = labelTimeline(rows);
  const subset = (k: RowKey) => {
    switch (k.by) {
      case "game":
        return gameRow(k.key, rows, labelsAt);

      case "difficulty": {
        const inTier = (id: string) => tierOf(id) === MAX_TIER[k.key];

        return {
          rows: rows.filter((r) => inTier(r.itemId)),
          labelsAt: only(labelsAt, inTier),
        };
      }

      case "prompt": {
        const mine = rows.filter((r) => focusKindOf(r.promptKind) === k.key);

        return { rows: mine, labelsAt: cardLabels(mine) };
      }
    }
  };

  return rowKeys(by).map((k) => {
    const s = subset(k);

    return rowOf(k, s.rows, s.labelsAt, window, now);
  });
}
