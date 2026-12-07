import type { WrongAnswer } from "@fluency-arcade/core/features/wordbook/wordbook";
import type { PromptKind, Reason } from "@fluency-arcade/core/game/types";

/** One round from an item's round log, as far as its wrong answers go. */
type LoggedAnswer = {
  kind: PromptKind;
  outcome: Reason;
  given: string | null;
};

/** One distinct wrong answer to an item in one prompt kind, and how often it was given. */
/**
 * The distinct wrong answers in an item's round log (newest first), most often
 * given first and at most `limit`. Blank answers are left out. On equal counts
 * the more recent answer leads, as the log is read newest first and the sort
 * keeps that order.
 */
export function wrongAnswers(
  roundsNewestFirst: readonly LoggedAnswer[],
  limit: number,
): WrongAnswer[] {
  const tally = new Map<string, WrongAnswer>();

  for (const r of roundsNewestFirst) {
    const given = r.given?.trim();

    if (r.outcome !== "wrong" || !given) {
      continue;
    }

    const key = `${r.kind}\u0000${given}`;
    const w = tally.get(key);

    if (w) {
      w.count += 1;
    } else {
      tally.set(key, { given, kind: r.kind, count: 1 });
    }
  }

  return [...tally.values()].sort((a, b) => b.count - a.count).slice(0, limit);
}
