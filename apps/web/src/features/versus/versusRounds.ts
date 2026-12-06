/**
 * What a versus room deals and how its answers are judged (ADR 0012): plain
 * functions over the pack, shared by the server referee, the Versus area and
 * the tests. Relative imports keep it loadable by `node --test`.
 */
import {
  boardFuseMs,
  LISTENING,
  MATCH,
  MAX_TIER,
  RACE,
  VERSUS,
  versusFuse,
} from "@fluency-arcade/core/config/game";
import {
  buildGapRound,
  gapPool,
} from "@fluency-arcade/core/game/minigames/gap-guard/gapGuardRounds";
import { seededListeningRound } from "@fluency-arcade/core/game/minigames/listening/listeningRounds";
import {
  matchPool,
  nextBoardWords,
} from "@fluency-arcade/core/game/minigames/matching-pairs/matchingPairsRounds";
import { seededChoiceRound } from "@fluency-arcade/core/game/minigames/multiple-choice/multipleChoiceRounds";
import {
  rankedSentenceRound,
  sentencePool,
} from "@fluency-arcade/core/game/minigames/sentence-building/sentenceBuildingRounds";
import { HAS_CONTENT } from "@fluency-arcade/core/game/minigames/shared/content";
import {
  VERSUS_MINIGAME_IDS,
  type VersusMinigameId,
} from "@fluency-arcade/core/game/minigames/shared/ids";
import type { RaceText } from "@fluency-arcade/core/game/minigames/typing-race/raceText";
import {
  buildRound,
  promptCards,
} from "@fluency-arcade/core/game/minigames/word-strike/wordStrikeRounds";
import type {
  Difficulty,
  Direction,
  Round,
} from "@fluency-arcade/core/game/types";
import { isAcceptedAnswer } from "@fluency-arcade/core/lib/matching";
import { drawOrder, rankOrder } from "@fluency-arcade/core/lib/random";
import { wordsUpToTier } from "@fluency-arcade/core/packs/index";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";

import { BOARD_SEPARATOR, rankedBoardRound } from "./versusPairs.ts";
import { dealRace, raceRound } from "./versusRace.ts";

/**
 * A room's settings. Direction applies to Word Strike only: Multiple choice
 * picks one per round, and the rest have none. The text, WORDS or
 * SENTENCES, applies to Typing race only.
 */
export interface RoomSettings {
  minigame: VersusMinigameId;
  direction: Direction;
  difficulty: Difficulty;
  raceText: RaceText;
}

/** Whether a room with these settings has anything to deal. */
export function canDeal(pack: LanguagePack, settings: RoomSettings): boolean {
  switch (settings.minigame) {
    case "word-strike":
      return promptCards(pack, settings).length > 0;
    case "gap-guard":
      return gapPool(pack, settings.difficulty).length > 0;
    case "sentence-building":
      return sentencePool(pack, settings.difficulty).length > 0;
    case "matching-pairs":
      return (
        HAS_CONTENT["matching-pairs"](pack) &&
        matchPool(pack, settings).length >= MATCH.pairsPerBoard
      );
    case "multiple-choice":
    case "listening":
      return (
        HAS_CONTENT[settings.minigame](pack) &&
        choicePool(pack, settings).length > 0
      );
    // A difficulty with no sentences deals words instead, as solo does.
    case "typing-race":
      return HAS_CONTENT["typing-race"](pack);

    default: {
      const unhandled: never = settings.minigame;

      throw new Error(`Unknown minigame ${String(unhandled)}`);
    }
  }
}

/** A room's settings apart from its game: what a RANDOM room draws its games with. */
type DrawSettings = Omit<RoomSettings, "minigame">;

/** The ticked games that have something to deal with these settings. */
const dealableGames = (
  pack: LanguagePack,
  settings: DrawSettings,
  ticked: readonly VersusMinigameId[],
) => ticked.filter((minigame) => canDeal(pack, { ...settings, minigame }));

/**
 * Whether ticked games make a RANDOM room: at least two (one ticked game is
 * just that game), none twice, and every one with something to deal.
 */
export function canDealRandom(
  pack: LanguagePack,
  settings: DrawSettings,
  ticked: readonly VersusMinigameId[],
): boolean {
  return (
    ticked.length >= 2 &&
    new Set(ticked).size === ticked.length &&
    dealableGames(pack, settings, ticked).length === ticked.length
  );
}

/**
 * A RANDOM room's game for the next match: equal chances over the ticked
 * games that can deal, never `previous` (the game just played) while another
 * can. Null when none can deal.
 */
export function drawGame(
  pack: LanguagePack,
  settings: DrawSettings,
  ticked: readonly VersusMinigameId[],
  previous: VersusMinigameId | null,
  random: () => number = Math.random,
): VersusMinigameId | null {
  const dealable = dealableGames(pack, settings, ticked);
  const fresh = dealable.filter((m) => m !== previous);
  const pool = fresh.length > 0 ? fresh : dealable;

  return pool.at(Math.floor(random() * pool.length)) ?? null;
}

/**
 * The game cards a RANDOM picker shows ticked, in the game grid's order: the
 * remembered ticks that can deal, or every dealable game when fewer than two
 * of those can. `dealable` is the picker's: until the pack's content loads,
 * every game it shows is taken to be dealable.
 */
export function shownTicks(
  dealable: (minigame: VersusMinigameId) => boolean,
  remembered: readonly VersusMinigameId[],
): VersusMinigameId[] {
  const games = VERSUS_MINIGAME_IDS.filter(dealable);
  const ticked = games.filter((m) => remembered.includes(m));

  return ticked.length >= 2 ? ticked : games;
}

/** What the room maker picks: the settings, and RANDOM's ticked games (null or absent for one fixed game). */
export interface RoomChoice extends RoomSettings {
  random?: readonly VersusMinigameId[] | null;
}

/** A room's settings with RANDOM's ticked games, null for one fixed game. */
export interface SettledRoom extends RoomSettings {
  randomGames: VersusMinigameId[] | null;
}

/** The same games, in any order; null (one fixed game) only matches null. */
export const sameGames = (
  a: readonly VersusMinigameId[] | null | undefined,
  b: readonly VersusMinigameId[] | null | undefined,
) =>
  !a || !b ? !a === !b : a.length === b.length && a.every((m) => b.includes(m));

/** Whether two choices are the same room: game (unless both are RANDOM), difficulty, direction, text and ticks. */
export function isSameChoice(a: RoomChoice, b: RoomChoice): boolean {
  return (
    sameGames(a.random, b.random) &&
    (a.random != null || a.minigame === b.minigame) &&
    a.difficulty === b.difficulty &&
    a.direction === b.direction &&
    a.raceText === b.raceText
  );
}

/**
 * The room a choice makes: the picked game, or for RANDOM a game drawn from
 * the ticked ones (never `previous`, the game just played, while another can
 * deal; `minigame` is then ignored), with the ticked games kept. A RANDOM
 * room whose ticks and difficulty stay as `current` keeps its drawn game, so
 * flipping the direction doesn't draw again. Null when the choice can't deal.
 */
export function settleChoice(
  pack: LanguagePack,
  { random, ...settings }: RoomChoice,
  previous: VersusMinigameId | null,
  current?: SettledRoom,
): SettledRoom | null {
  if (!random) {
    return canDeal(pack, settings) ? { ...settings, randomGames: null } : null;
  }

  const kept = {
    ...settings,
    minigame: current?.minigame ?? settings.minigame,
  };

  if (
    current &&
    sameGames(random, current.randomGames) &&
    settings.difficulty === current.difficulty &&
    canDeal(pack, kept)
  ) {
    return { ...kept, randomGames: [...random] };
  }

  const minigame = canDealRandom(pack, settings, random)
    ? drawGame(pack, settings, random, previous)
    : null;

  return minigame && { ...settings, minigame, randomGames: [...random] };
}

/** Multiple choice's and Listening's words within the room's difficulty, as solo draws them. */
const choicePool = (pack: LanguagePack, settings: RoomSettings) =>
  wordsUpToTier(pack, MAX_TIER[settings.difficulty]);

/**
 * The prompt ids a match deals, in order: the minigame's shuffled draw within
 * the difficulty, as solo deals it. Word Strike deals one word of each prompt
 * card (its prompt is the word itself); Gap Guard deals gap sentences, and
 * Sentence building buildable ones; Multiple choice and Listening deal words.
 * Matching pairs deals boards: a board's word ids, joined, picked as solo
 * picks them (never two words with the same answer on one board).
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

    case "sentence-building": {
      const draw = drawOrder(sentencePool(pack, settings.difficulty));

      return deal(() => draw.next().id);
    }

    case "matching-pairs": {
      const pool = matchPool(pack, settings);
      const draw = drawOrder(pool);

      return deal(() =>
        nextBoardWords(pack, draw, pool.length)
          .map((w) => w.id)
          .join(BOARD_SEPARATOR),
      );
    }

    case "multiple-choice":

    case "listening": {
      const draw = drawOrder(choicePool(pack, settings));

      return deal(() => draw.next().id);
    }

    // One race per match, its whole text one prompt id.
    case "typing-race":
      return [dealRace(pack, settings.raceText, settings.difficulty)];

    default: {
      const unhandled: never = settings.minigame;

      throw new Error(`Unknown minigame ${String(unhandled)}`);
    }
  }
}

/**
 * What PLAYER 1's settings change writes to the room: the new settings and
 * RANDOM's ticked games (null for one fixed game), a draw dealt again for
 * them, and both REMATCH presses cancelled, so a rematch only starts once
 * both players have seen what it plays.
 */
export function settingsChange(
  pack: LanguagePack,
  { randomGames, ...settings }: SettledRoom,
) {
  return {
    ...settings,
    randomGames,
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
 * gap's options and a sentence's tiles are sorted by it, a Multiple choice
 * word's rank seeds its way round, wrong options and option order, and a
 * Listening word's its wrong options and their order, and a board's tiles
 * are sorted by their keys (see `tileKey`).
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
  const gapOf = (id: string) => {
    const gap = pack.gaps.find((g) => g.id === id);

    if (!gap) {
      throw new Error(`Unknown gap ${id} in ${pack.meta.id}`);
    }

    return gap;
  };

  switch (settings.minigame) {
    case "word-strike":
      return buildRound(pack, settings, wordOf(promptId));
    case "multiple-choice":
      return seededChoiceRound(pack, wordOf(promptId), rank(promptId));
    case "listening":
      return seededListeningRound(pack, wordOf(promptId), rank(promptId));

    case "gap-guard": {
      const gap = gapOf(promptId);

      return buildGapRound(pack, gap, rankOrder(gap.options, rank));
    }

    case "sentence-building":
      return rankedSentenceRound(pack, gapOf(promptId), rank);
    case "matching-pairs":
      return rankedBoardRound(pack, promptId, rank);
    case "typing-race":
      return raceRound(pack, promptId);

    default: {
      const unhandled: never = settings.minigame;

      throw new Error(`Unknown minigame ${String(unhandled)}`);
    }
  }
}

/**
 * A round's fuse after this many hearts broken: the versus fuse, or for a
 * Matching pairs board, one fuse for the whole board built from it, as
 * solo's; a Typing race runs solo's one clock.
 */
export function roundFuseMs(
  minigame: VersusMinigameId,
  heartsBroken: number,
): number {
  if (minigame === "typing-race") {
    return RACE.runMs;
  }

  return minigame === "matching-pairs"
    ? boardFuseMs(versusFuse(heartsBroken), MATCH.pairsPerBoard)
    : versusFuse(heartsBroken);
}

/**
 * When a round's fuse runs out (server clock, ms): `fuseMs` after its prompt
 * shows. A Listening round first gives the word `firstSayingMaxMs` to be said
 * in both browsers, its fuse drawn waiting; solo waits for each browser's own
 * saying instead, which two browsers can't share.
 */
export const roundDeadline = (
  minigame: VersusMinigameId,
  startsAt: number,
  fuseMs: number,
): number =>
  startsAt +
  (minigame === "listening" ? LISTENING.firstSayingMaxMs : 0) +
  fuseMs;

/** Whether an answer (typed, or a picked option) is right for the round, by the pack's matching settings. */
export const isRightAnswer = (
  pack: LanguagePack,
  round: Round,
  given: string,
): boolean =>
  isAcceptedAnswer(given, round.accepted, pack.matching, round.answerLang.code);
