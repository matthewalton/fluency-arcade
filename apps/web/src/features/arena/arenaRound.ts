/**
 * How the Arena referee builds and judges a dealt challenge (#418): plain
 * functions over the pack, so they can be tested with `node --test`. A
 * challenge is rebuilt from its row whenever it is needed; `rank` is fixed by
 * the server per challenge (see `arenaRank`), so its options, tiles and wrong
 * answers never change and can't be worked out ahead.
 */
import { ARENA } from "@fluency-arcade/core/config/game";
import { judgePair } from "@fluency-arcade/core/features/versus/versusPairs";
import {
  isRightAnswer,
  roomRound,
} from "@fluency-arcade/core/features/versus/versusRounds";
import { choiceRound } from "@fluency-arcade/core/game/minigames/multiple-choice/multipleChoiceRounds";
import type { ArenaMinigameId } from "@fluency-arcade/core/game/minigames/shared/ids";
import type {
  PromptKind,
  Reason,
  Round,
} from "@fluency-arcade/core/game/types";
import { seededRandom } from "@fluency-arcade/core/lib/random";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";

/** What a challenge's row keeps of it. */
export interface DealtRow {
  minigame: ArenaMinigameId;
  promptId: string;
  promptKind: PromptKind;
}

type Rank = (option: string) => string;

/** A dealt challenge as a round. Retired prompts still resolve (ADR 0007). */
export function arenaRound(
  pack: LanguagePack,
  row: DealtRow,
  rank: Rank,
): Round {
  const direction = row.promptKind === "toBase" ? "toBase" : "toTarget";

  // Asked the way round it was dealt (and rated), not the way a versus seed would pick.
  if (row.minigame === "multiple-choice") {
    const word = pack.words.find((w) => w.id === row.promptId);

    if (!word) {
      throw new Error(`Unknown word ${row.promptId} in ${pack.meta.id}`);
    }

    return choiceRound(
      pack,
      word,
      direction,
      seededRandom(rank(row.promptId)),
      () => true,
    );
  }

  return roomRound(
    pack,
    {
      minigame: row.minigame,
      direction,
      // Unused once dealt: only a versus room's draw reads them.
      difficulty: "hard",
      raceText: "words",
    },
    row.promptId,
    rank,
  );
}

/**
 * One answer to an open challenge: its outcome when that decides it, and on a
 * matching board the pairs claimed with it. A right pair that leaves pairs
 * to claim keeps the board open; the first wrong pair misses it. Null for a
 * pair already claimed, which changes nothing.
 */
export function judgeArena(
  pack: LanguagePack,
  round: Round,
  rank: Rank,
  given: string,
  claimed: readonly string[],
): { outcome?: Reason; claimed?: string[] } | null {
  if (!round.board) {
    return { outcome: isRightAnswer(pack, round, given) ? "correct" : "wrong" };
  }

  const itemId = judgePair(round, rank, given);

  if (itemId == null) {
    return { outcome: "wrong" };
  }

  if (claimed.includes(itemId)) {
    return null;
  }

  const next = [...claimed, itemId];

  return next.length >= Math.min(ARENA.boardPairs, round.board.pairs.length)
    ? { outcome: "correct", claimed: next }
    : { claimed: next };
}
