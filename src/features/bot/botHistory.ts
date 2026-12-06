/**
 * What a bot game adds to the player's word history (#452, ADR 0008):
 * versus's round rule (#425) with the player as PLAYER 1 and the bot as
 * PLAYER 2, kept as one recorded game with mode `bot` and no score, which
 * names the bot and how the match ended for the player (#451). Times
 * are the browser's (performance.now). Relative imports keep it loadable by
 * `node --test`.
 */
import { type BotId, HISTORY_LIMITS } from "../../config/game.ts";
import {
  duelDirection,
  type VersusMinigameId,
} from "../../game/minigames/shared/ids.ts";
import type { Direction, Round } from "../../game/types.ts";
import type { DuelRecord } from "../../server/history.ts";
import type { BOT_RESULTS } from "../../server/schema.ts";
import type { Claims } from "../versus/versusPairs.ts";
import {
  answerLog,
  boardTimeoutLog,
  pairLog,
  type SeatRound,
} from "../versus/versusRoundLog.ts";

type RoundRecord = DuelRecord["rounds"][number];
type Asked = Pick<Round, "itemId" | "promptId" | "promptKind">;

/** The player's seat; the bot plays `BOT_SEAT`. */
const YOU = "p1";

/**
 * A bot round has no deadline from a server, so the fuse's start stands in
 * for one, with no length: versus's round log times an answer from its
 * deadline less its length, which is then the fuse's start.
 */
const fuseFrom = (start: number) => ({ deadline: new Date(start), fuseMs: 0 });

/** Your answer in a one-answer round: right, or a miss even if the bot takes the round after. */
export const youAnswered = (
  round: Asked,
  given: string,
  right: boolean,
  fuseStart: number,
  at: number,
): SeatRound[] =>
  answerLog(
    {
      ...fuseFrom(fuseStart),
      winner: right ? YOU : null,
      p1Given: given,
      p2Given: null,
    },
    round,
    YOU,
    new Date(at),
  );

/** A one-answer round's fuse ran out with nobody right: too slow, unless you answered (`youGiven`). */
export const roundTimedOut = (
  round: Asked,
  youGiven: string | null,
  at: number,
): SeatRound[] =>
  answerLog(
    { ...fuseFrom(at), winner: null, p1Given: youGiven, p2Given: null },
    round,
    "deadline",
    new Date(at),
  );

/** Your pair on a Matching pairs board: right for the pair you claimed (`claimed`), or a miss for a wrong pair's word tile. */
export const youPaired = (
  round: Pick<Round, "board">,
  rank: (option: string) => string,
  given: string,
  claimed: string | null,
  fuseStart: number,
  at: number,
): SeatRound[] =>
  pairLog(round, rank, YOU, given, claimed, fuseFrom(fuseStart), new Date(at));

/** A board whose fuse ran out with these claims: too slow on its first pair nobody claimed. */
export const boardTimedOut = (
  round: Pick<Round, "board">,
  claims: Claims,
  at: number,
): SeatRound[] =>
  boardTimeoutLog(
    round,
    { p1Pairs: [...claims.p1], p2Pairs: [...claims.p2] },
    new Date(at),
  );

/** Your rows of the round log, as word history keeps them: `stage` is the round's number, times are from the match's first prompt. */
export const botRounds = (
  rows: readonly SeatRound[],
  stage: number,
  startedAt: number,
): RoundRecord[] =>
  rows
    .filter((r) => r.seat === YOU)
    .map((r) => ({
      itemId: r.itemId,
      promptId: r.promptId,
      promptKind: r.promptKind,
      outcome: r.outcome,
      given: r.given,
      answerMs: r.answerMs == null ? null : Math.round(r.answerMs),
      stage,
      atMs: Math.round(Math.max(0, r.at.getTime() - startedAt)),
    }));

/** A bot match as one recorded game: mode `bot`, no score (bot games keep no best), its stage the last round played. */
export function botRecord(
  id: string,
  meta: { packId: string; minigameId: VersusMinigameId; direction: Direction },
  rounds: readonly RoundRecord[],
  lastRound: number,
  startedAt: number,
  endedAt: number,
): DuelRecord {
  const durationMs = Math.round(Math.max(0, endedAt - startedAt));

  return {
    id,
    packId: meta.packId,
    minigameId: meta.minigameId,
    direction: duelDirection(meta.minigameId, meta.direction),
    mode: "bot",
    score: 0,
    stageReached: Math.max(1, lastRound),
    durationMs,
    rounds: rounds
      .slice(0, HISTORY_LIMITS.maxRounds)
      .map((r) => ({ ...r, atMs: Math.min(durationMs, r.atMs) })),
  };
}

/** How a bot game ended for the player, as its versus record keeps it. */
export type BotResult = (typeof BOT_RESULTS)[number];

/** A match dealt in rounds by the hearts left: whoever has none lost; null while both have some. */
export const heartsResult = (hearts: {
  you: number;
  rival: number;
}): BotResult | null =>
  hearts.rival === 0 ? "won" : hearts.you === 0 ? "lost" : null;

/**
 * The bot and result a bot game's save carries; `result` is null while the
 * match is still on, so a match left mid-way counts as lost, as a room's
 * leaver loses.
 */
export const botEnding = (
  bot: BotId,
  result: BotResult | null,
): Pick<DuelRecord, "bot" | "botResult"> => ({
  bot,
  botResult: result ?? "lost",
});
