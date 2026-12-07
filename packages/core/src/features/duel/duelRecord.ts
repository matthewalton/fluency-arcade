import { HISTORY_LIMITS } from "../../config/game.ts";
import type { DuelState } from "../../game/duel.ts";
import type { MinigameId } from "../../game/minigames/shared/ids.ts";
import type { Direction } from "../../game/types.ts";

/**
 * A finished or abandoned solo duel as an app sends it to the account's word
 * history (ADR 0008): the web app and the mobile app send the same shape, and
 * the server checks all of it. `id` is made by the app, so a duel sent twice
 * is kept once; times are offsets in whole ms, anchored by the server's clock.
 */
export function duelRecordOf(
  id: string,
  meta: {
    packId: string;
    minigameId: MinigameId;
    direction: Direction | null;
    daily?: { day: string };
  },
  state: Pick<DuelState, "score" | "stage" | "startedAt" | "rounds">,
  endedAt: number,
) {
  const { daily, ...rest } = meta;

  return {
    id,
    ...rest,
    daily,
    mode: "solo" as const,
    score: state.score,
    stageReached: state.stage,
    durationMs: Math.round(Math.max(0, endedAt - state.startedAt)),
    rounds: state.rounds.slice(0, HISTORY_LIMITS.maxRounds).map((p) => ({
      itemId: p.round.itemId,
      promptId: p.round.promptId,
      promptKind: p.round.promptKind,
      outcome: p.reason,
      given:
        p.reason === "timeout"
          ? null
          : (p.given ?? "").slice(0, HISTORY_LIMITS.maxGivenLength),
      answerMs: p.answerMs == null ? null : Math.round(p.answerMs),
      stage: p.stage,
      atMs: Math.round(p.atMs),
    })),
  };
}
