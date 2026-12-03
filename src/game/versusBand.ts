/**
 * The versus band: what the round's end says in a versus duel, in place of
 * solo's feedback. Plain data, so the prompt board and a play area draw the
 * same thing. Relative imports keep it loadable by `node --test`.
 */
import { fill, strings } from "../i18n/strings.ts";
import type { Outcome, Phase } from "./types.ts";

export interface VersusBandView {
  /** right: you struck first; wrong: the rival did; none: nobody was right; out: you answered wrong and wait. */
  tone: "right" | "wrong" | "none" | "out";
  label: string;
  /** What follows the label: the pack's cheer, the round's answer, or nothing. */
  word: "cheer" | "reveal" | null;
}

/** The band for this moment of the round; null while it is open and this player is still in. */
export function versusBand({
  phase,
  outcome,
  out,
  rivalName,
  board = false,
}: {
  phase: Phase;
  outcome: Outcome | null;
  /** This player answered wrong and is out of the open round. */
  out: boolean;
  rivalName: string;
  /** A Matching pairs board: a whole board, so no one answer to show, and nobody clearing it is TIME UP. */
  board?: boolean;
}): VersusBandView | null {
  if (phase === "resolving" && outcome) {
    if (outcome.loser === "rival") {
      return {
        tone: "right",
        label: fill(strings.versus.youFirst, { rival: rivalName }),
        word: "cheer",
      };
    }

    if (outcome.loser === "you" && board) {
      return {
        tone: "wrong",
        label: fill(strings.versus.rivalCleared, { rival: rivalName }),
        word: null,
      };
    }

    if (outcome.loser === "you") {
      return {
        tone: "wrong",
        label: fill(strings.versus.rivalFirst, { rival: rivalName }),
        word: "reveal",
      };
    }

    if (board) {
      return { tone: "none", label: strings.timeUp, word: null };
    }

    return {
      tone: "none",
      label:
        outcome.reason === "wrong"
          ? strings.versus.bothWrong
          : strings.versus.bothSlow,
      word: "reveal",
    };
  }

  if (phase === "playing" && out) {
    return { tone: "out", label: strings.versus.lockedOut, word: null };
  }

  return null;
}
