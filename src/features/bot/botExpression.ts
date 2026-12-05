/**
 * The bot's face (ADR 0021): which of its four expressions shows. Plain
 * data, so the face component stays a picture. Relative imports keep it
 * loadable by `node --test`.
 */
import type { Phase, Side } from "../../game/types.ts";

/** idle also stands for thinking; out is game over, lost. */
export type BotExpression = "idle" | "pleased" | "annoyed" | "out";

/** The expression for this moment: `loser` is the latest outcome's, `botOut` that the bot answered this round wrong. */
export function botExpression({
  phase,
  loser,
  botOut,
  botHearts,
}: {
  phase: Phase;
  loser: Side | null;
  botOut: boolean;
  botHearts: number;
}): BotExpression {
  if (phase === "gameOver") {
    return botHearts === 0 ? "out" : "pleased";
  }

  if (phase === "resolving" && loser) {
    return loser === "you" ? "pleased" : "annoyed";
  }

  return botOut ? "annoyed" : "idle";
}
