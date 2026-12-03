/**
 * What a versus room deals and how its answers are judged (ADR 0012): plain
 * functions over the pack, shared by the server referee, the Versus area and
 * the tests. Relative imports keep it loadable by `node --test`.
 */
import { MAX_TIER, VERSUS } from "../config/game.ts";
import { isAcceptedAnswer } from "../lib/matching.ts";
import { drawOrder } from "../lib/random.ts";
import { wordsUpToTier } from "../packs/index.ts";
import type { LanguagePack } from "../packs/types.ts";
import { HAS_CONTENT } from "./minigames/content.ts";
import { buildGapRound, gapPool } from "./minigames/gapGuardRounds.ts";
import type { VersusMinigameId } from "./minigames/ids.ts";
import { seededChoiceRound } from "./minigames/multipleChoiceRounds.ts";
import { buildRound, promptCards } from "./minigames/wordStrikeRounds.ts";
import type { Difficulty, Direction, Round } from "./types.ts";

/** A room's settings. Direction applies to Word Strike only: Multiple choice picks one per round. */
export interface RoomSettings {
  minigame: VersusMinigameId;
  direction: Direction;
  difficulty: Difficulty;
}

/** Whether a room with these settings has anything to deal. */
export function canDeal(pack: LanguagePack, settings: RoomSettings): boolean {
  switch (settings.minigame) {
    case "word-strike":
      return promptCards(pack, settings).length > 0;
    case "gap-guard":
      return gapPool(pack, settings.difficulty).length > 0;
    case "multiple-choice":
      return (
        HAS_CONTENT["multiple-choice"](pack) &&
        choicePool(pack, settings).length > 0
      );

    default: {
      const unhandled: never = settings.minigame;

      throw new Error(`Unknown minigame ${String(unhandled)}`);
    }
  }
}

/** Multiple choice's words within the room's difficulty, as solo draws them. */
const choicePool = (pack: LanguagePack, settings: RoomSettings) =>
  wordsUpToTier(pack, MAX_TIER[settings.difficulty]);

/**
 * The prompt ids a match deals, in order: the minigame's shuffled draw within
 * the difficulty, as solo deals it. Word Strike deals one word of each prompt
 * card (its prompt is the word itself); Gap Guard deals gap sentences;
 * Multiple choice deals words.
 */
export function dealDraw(pack: LanguagePack, settings: RoomSettings): string[] {
  const deal = (next: () => string) =>
    Array.from({ length: VERSUS.maxRounds }, next);

  switch (settings.minigame) {
    case "word-strike": {
      const draw = drawOrder(promptCards(pack, settings));

      return deal(() => {
        const card = draw.next();

        return card[Math.floor(Math.random() * card.length)].id;
      });
    }

    case "gap-guard": {
      const draw = drawOrder(gapPool(pack, settings.difficulty));

      return deal(() => draw.next().id);
    }

    case "multiple-choice": {
      const draw = drawOrder(choicePool(pack, settings));

      return deal(() => draw.next().id);
    }

    default: {
      const unhandled: never = settings.minigame;

      throw new Error(`Unknown minigame ${String(unhandled)}`);
    }
  }
}

/**
 * What PLAYER 1's settings change writes to the room: the new settings, a
 * draw dealt again for them, and both REMATCH presses cancelled, so a
 * rematch only starts once both players have seen what it plays.
 */
export function settingsChange(pack: LanguagePack, settings: RoomSettings) {
  return {
    ...settings,
    draw: dealDraw(pack, settings),
    p1Rematch: false,
    p2Rematch: false,
  };
}

/** The game and direction a round was dealt with; null for a round dealt by the code live before rounds kept their own. */
export interface DealtWith {
  minigame: VersusMinigameId | null;
  direction: Direction | null;
}

/**
 * The settings a round is rebuilt with: the game and direction it was dealt
 * with, so a finished match's rounds stay as played after PLAYER 1 changes
 * the room's at game over. A round dealt before rounds kept their own takes
 * the room's. Difficulty is always the room's: only the draw uses it.
 */
export const dealtSettings = (
  settings: RoomSettings,
  round: DealtWith,
): RoomSettings => ({
  ...settings,
  minigame: round.minigame ?? settings.minigame,
  direction: round.direction ?? settings.direction,
});

/**
 * A dealt prompt as a round. Retired prompts still resolve (ADR 0007). `rank`
 * is fixed by the server per round, so both players see the same round: a
 * gap's options are sorted by it, and a Multiple choice word's rank seeds its
 * way round, wrong options and option order.
 */
export function roomRound(
  pack: LanguagePack,
  settings: RoomSettings,
  promptId: string,
  rank: (option: string) => string,
): Round {
  const wordOf = (id: string) => {
    const word = pack.words.find((w) => w.id === id);

    if (!word) {
      throw new Error(`Unknown word ${id} in ${pack.meta.id}`);
    }

    return word;
  };

  switch (settings.minigame) {
    case "word-strike":
      return buildRound(pack, settings, wordOf(promptId));
    case "multiple-choice":
      return seededChoiceRound(pack, wordOf(promptId), rank(promptId));

    case "gap-guard": {
      const gap = pack.gaps.find((g) => g.id === promptId);

      if (!gap) {
        throw new Error(`Unknown gap ${promptId} in ${pack.meta.id}`);
      }

      const keyed = gap.options.map((option) => ({
        option,
        key: rank(option),
      }));

      keyed.sort((a, b) => (a.key < b.key ? -1 : a.key > b.key ? 1 : 0));

      return buildGapRound(
        pack,
        gap,
        keyed.map((k) => k.option),
      );
    }

    default: {
      const unhandled: never = settings.minigame;

      throw new Error(`Unknown minigame ${String(unhandled)}`);
    }
  }
}

/** Whether an answer (typed, or a picked option) is right for the round, by the pack's matching settings. */
export const isRightAnswer = (
  pack: LanguagePack,
  round: Round,
  given: string,
): boolean =>
  isAcceptedAnswer(given, round.accepted, pack.matching, round.answerLang.code);
