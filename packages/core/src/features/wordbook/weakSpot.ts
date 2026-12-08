/**
 * The Wordbook's weak spot (#599): the prompt kind an account got right
 * least often this week, when it stands out from the rest. Worked out from
 * the round log on read.
 */
import { WORDBOOK } from "../../config/game.ts";
import type { AnswerRow } from "../../game/fsrs/dueCards.ts";
import type { PromptKind } from "../../game/types.ts";

/**
 * The prompt kinds as players see them, in the order they are named:
 * target to base (where Listening counts, #591), base to target, gap
 * sentences, and both matching kinds as one.
 */
export const FOCUS_KINDS = ["toBase", "toTarget", "gap", "matching"] as const;
export type FocusKind = (typeof FOCUS_KINDS)[number];

/** A prompt kind as players see it; null for Typing race, which never counts. */
export function focusKindOf(kind: PromptKind): FocusKind | null {
  switch (kind) {
    case "toBase":
    case "toTarget":
    case "gap":
      return kind;
    case "matchToTarget":
    case "matchToBase":
      return "matching";
    case "typing":
      return null;
  }
}

/** The weak spot: its kind, and the shares right (0 to 1) in it and in every other answer this week. */
export type WeakSpot = { kind: FocusKind; right: number; rest: number };

type Tally = { right: number; total: number };

const share = (t: Tally) => t.right / t.total;

/**
 * The weak spot among `rows` in the week up to `now`: the kind with the
 * lowest share right among kinds answered `WORDBOOK.focusWeakAnswers`
 * times or more, when at least two kinds qualify and it is
 * `WORDBOOK.focusWeakGap` points or more below every other answer of the week.
 * Ties go to the earlier kind in `FOCUS_KINDS`. Null when there is none.
 */
export function weakSpot(
  rows: readonly AnswerRow[],
  now: Date,
): WeakSpot | null {
  const from = now.getTime() - WORDBOOK.weekDays * 86_400_000;
  const tallies = new Map<FocusKind, Tally>();

  for (const row of rows) {
    const kind = focusKindOf(row.promptKind);

    if (kind && row.at.getTime() > from && row.at <= now) {
      const tally = tallies.get(kind) ?? { right: 0, total: 0 };

      tally.total += 1;
      tally.right += row.outcome === "correct" ? 1 : 0;
      tallies.set(kind, tally);
    }
  }

  const qualifying = FOCUS_KINDS.flatMap((kind) => {
    const tally = tallies.get(kind);

    return tally && tally.total >= WORDBOOK.focusWeakAnswers
      ? [{ kind, tally }]
      : [];
  });
  const weakest = qualifying.reduce<(typeof qualifying)[number] | undefined>(
    (low, q) => (!low || share(q.tally) < share(low.tally) ? q : low),
    undefined,
  );

  if (qualifying.length < 2 || !weakest) {
    return null;
  }

  const rest = [...tallies]
    .filter(([kind]) => kind !== weakest.kind)
    .reduce(
      (sum, [, t]) => ({
        right: sum.right + t.right,
        total: sum.total + t.total,
      }),
      { right: 0, total: 0 },
    );
  const right = share(weakest.tally);

  // In whole points, so 70% against 80% is 10 points apart.
  return Math.round((share(rest) - right) * 100) >= WORDBOOK.focusWeakGap
    ? { kind: weakest.kind, right, rest: share(rest) }
    : null;
}
