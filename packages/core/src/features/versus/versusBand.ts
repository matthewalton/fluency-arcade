/**
 * The versus band: what the round's end says in a versus duel, in place of
 * solo's feedback. Plain data, so the prompt board and a play area draw the
 * same thing. Relative imports keep it loadable by `node --test`.
 */
import type { Outcome, Phase } from "../../game/types.ts";

/** The band's labels, read from the app's interface text: its translator (next-intl's on the web, use-intl's in the mobile app) fits as it is. */
interface VersusBandText {
  (
    key:
      | "versus.wrongPair"
      | "versus.lockedOut"
      | "versus.bothWrong"
      | "versus.bothSlow",
  ): string;
  (
    key: "versus.youFirst" | "versus.rivalFirst",
    values: { rival: string },
  ): string;
  (
    key: "versus.boardWon" | "versus.boardDraw" | "versus.boardTimeDraw",
    values: { mine: number; theirs: number },
  ): string;
  (
    key: "versus.boardLost",
    values: { mine: number; theirs: number; rival: string },
  ): string;
}

export interface VersusBandView {
  /** right: you struck first; wrong: the rival did; none: nobody was right; out: you answered wrong and wait. */
  tone: "right" | "wrong" | "none" | "out";
  label: string;
  /** What follows the label: the pack's cheer, the round's answer, or nothing. */
  word: "cheer" | "reveal" | null;
  /** Arena (#515): interface text in the word's place, as after an attack sent. */
  line?: string;
  /** A wrong pair's lockout: how many of its pips are still lit. */
  pips?: number;
}

/** A shared Matching pairs board: each player's pairs, and the lockout's pips still lit for this one. */
interface BoardBand {
  you: number;
  rival: number;
  pips: number;
}

/** The band once a shared board ends: who took it, by how many pairs, or a draw. */
function boardEndBand(
  outcome: Outcome,
  { you, rival }: BoardBand,
  rivalName: string,
  t: VersusBandText,
): VersusBandView {
  const pairs = { mine: you, theirs: rival };

  switch (outcome.loser) {
    case "rival":
      return {
        tone: "right",
        label: t("versus.boardWon", pairs),
        word: "cheer",
      };
    case "you":
      return {
        tone: "wrong",
        label: t("versus.boardLost", { ...pairs, rival: rivalName }),
        word: null,
      };
    case null:
      return {
        tone: "none",
        label: t(
          outcome.reason === "timeout"
            ? "versus.boardTimeDraw"
            : "versus.boardDraw",
          pairs,
        ),
        word: null,
      };
  }
}

/** The band for this moment of the round; null while it is open and this player is still in. */
export function versusBand(
  {
    phase,
    outcome,
    out,
    rivalName,
    board,
  }: {
    phase: Phase;
    outcome: Outcome | null;
    /** This player answered wrong and is out of the open round; on a board, locked out for a moment. */
    out: boolean;
    rivalName: string;
    /** A shared Matching pairs board: a whole board, so no one answer to show. */
    board?: BoardBand;
  },
  t: VersusBandText,
): VersusBandView | null {
  if (phase === "resolving" && outcome && board) {
    return boardEndBand(outcome, board, rivalName, t);
  }

  if (phase === "playing" && out && board) {
    return {
      tone: "out",
      label: t("versus.wrongPair"),
      word: null,
      pips: board.pips,
    };
  }

  if (phase === "resolving" && outcome) {
    if (outcome.loser === "rival") {
      return {
        tone: "right",
        label: t("versus.youFirst", { rival: rivalName }),
        word: "cheer",
      };
    }

    if (outcome.loser === "you") {
      return {
        tone: "wrong",
        label: t("versus.rivalFirst", { rival: rivalName }),
        word: "reveal",
      };
    }

    return {
      tone: "none",
      label:
        outcome.reason === "wrong"
          ? t("versus.bothWrong")
          : t("versus.bothSlow"),
      word: "reveal",
    };
  }

  if (phase === "playing" && out) {
    return { tone: "out", label: t("versus.lockedOut"), word: null };
  }

  return null;
}
