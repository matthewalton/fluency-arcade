/**
 * Multiple choice's rounds: plain functions with no React, so they can be
 * tested with `node --test`. Relative imports keep it loadable there.
 */
import { MAX_TIER, RULES } from "../../../config/game.ts";
import { isAcceptedAnswer } from "../../../lib/matching.ts";
import {
  drawOrder,
  dueRankOf,
  seededRandom,
  shuffle,
} from "../../../lib/random.ts";
import { askableWords, wordsUpToTier } from "../../../packs/index.ts";
import type { LanguagePack, WordItem } from "../../../packs/types.ts";
import {
  answerLang,
  type Direction,
  langText,
  type MinigameOptions,
  type Round,
  type RoundDraw,
  type RoundRules,
  targetText,
} from "../../types.ts";
import { sameAnswer } from "../shared/sameAnswer.ts";
import {
  acceptedBases,
  acceptedTargets,
  practiceWords,
} from "../word-strike/wordStrikeRounds.ts";

/**
 * The wrong options for a word: other words of the pack whose shown text is
 * not accepted as the round's answer (`isRight`, so homographs, folded
 * accents and dropped articles count) and that share neither an answer nor a
 * meaning with the word or each other. Nearest tier first, random within a
 * tier by `random` (pack order when null). Fewer than asked only in a pack too
 * small to have enough.
 */
export function distractors(
  pack: LanguagePack,
  word: WordItem,
  count: number,
  random: (() => number) | null,
  shown: (w: WordItem) => string,
  isRight: (text: string) => boolean,
): WordItem[] {
  const pool = askableWords(pack).filter((w) => w.id !== word.id);
  const near = (random ? shuffle(pool, random) : pool).sort(
    (a, b) => Math.abs(a.tier - word.tier) - Math.abs(b.tier - word.tier),
  );
  const picked: WordItem[] = [];

  // Matching is slow, so only the candidates reached are checked, not the
  // whole pack: checking every word made each round scan the pack.
  for (const candidate of near) {
    if (picked.length === count) {
      break;
    }

    if (
      !isRight(shown(candidate)) &&
      ![word, ...picked].some((other) => sameAnswer(pack, candidate, other))
    ) {
      picked.push(candidate);
    }
  }

  return picked;
}

/**
 * A word as a round asked in one direction, with the right option and the
 * wrong ones; shuffled for a duel, in a fixed order for the preview.
 */
export const buildChoiceRound = (
  pack: LanguagePack,
  word: WordItem,
  direction: Direction,
  random: boolean,
  /** A sample on a card: only wrong options whose text fits its chips. */
  fits: (text: string) => boolean = () => true,
): Round =>
  choiceRound(pack, word, direction, random ? Math.random : null, fits);

/**
 * A word as a versus round: its way round, wrong options and option order all
 * follow from `seed`, so every caller with the same seed gets the same round.
 */
export function seededChoiceRound(
  pack: LanguagePack,
  word: WordItem,
  seed: string,
): Round {
  const random = seededRandom(seed);

  return choiceRound(pack, word, randomDirection(random), random, () => true);
}

/** A word as a round asked in one direction, its wrong options and order by `random` (pack order, right first, when null). */
export function choiceRound(
  pack: LanguagePack,
  word: WordItem,
  direction: Direction,
  random: (() => number) | null,
  fits: (text: string) => boolean,
  /** The right answers, where the minigame takes more than the way round does. */
  rightAnswers?: string[],
): Round {
  const { target, base } = pack.meta;
  const toTarget = direction === "toTarget";
  const shown = (w: WordItem) => (toTarget ? w.target : w.base[0]);
  const answer = toTarget ? target : base;
  const accepted =
    rightAnswers ??
    (toTarget
      ? acceptedTargets(pack, word.base[0])
      : acceptedBases(pack, word));
  const isRight = (text: string) =>
    isAcceptedAnswer(text, accepted, pack.matching, answer.code);
  const wrong = distractors(
    pack,
    word,
    RULES.choiceOptions - 1,
    random,
    shown,
    (text) => isRight(text) || !fits(text),
  );
  const options = [word, ...wrong].map(shown);
  const readings = toTarget
    ? Object.fromEntries(
        [word, ...wrong].flatMap((w) =>
          w.reading ? [[w.target, w.reading]] : [],
        ),
      )
    : {};

  return {
    itemId: word.id,
    promptId: word.id,
    promptKind: direction,
    tier: word.tier,
    prompt: toTarget ? langText(base, word.base[0]) : targetText(target, word),
    accepted,
    reveal: toTarget ? targetText(target, word) : langText(base, word.base[0]),
    answerLang: answerLang(answer),
    options: random ? shuffle(options, random) : options,
    ...(Object.keys(readings).length > 0 && { readings }),
  };
}

/** Which way round a round asks, picked at random per round (by `random`, `Math.random` unless seeded). */
function randomDirection(random: () => number = Math.random): Direction {
  return random() < 0.5 ? "toTarget" : "toBase";
}

/**
 * A draw order over these words, each dealt as `build` makes its round; an
 * account's missed items are worked in early.
 */
export function choiceDraw(
  words: readonly WordItem[],
  build: (word: WordItem) => Round,
): RoundDraw {
  const draw = drawOrder(words);

  return {
    next: () => build(draw.next()),
    workIn: (dueItemIds) => {
      draw.workIn(dueRankOf(dueItemIds, (word) => [word.id]));
    },
  };
}

/** The words in the difficulty's tiers, in a shuffled draw order, each asked a random way round. */
export function startChoiceDraw(
  pack: LanguagePack,
  opts: MinigameOptions,
): RoundDraw {
  return choiceDraw(wordsUpToTier(pack, MAX_TIER[opts.difficulty]), (word) =>
    buildChoiceRound(pack, word, randomDirection(), true),
  );
}

/** A practice duel deals the missed words themselves, each its own round. */
export function startChoicePracticeDraw(
  pack: LanguagePack,
  itemIds: readonly string[],
): RoundDraw {
  const draw = drawOrder(practiceWords(pack, itemIds));

  return {
    next: () => buildChoiceRound(pack, draw.next(), randomDirection(), true),
    workIn: () => {},
  };
}

/** Multiple choice's rules, the same in every app: its sample round and its draw. */
export const multipleChoiceRules: RoundRules = {
  id: "multiple-choice",
  // The pack's first word, asked to the target language, its options in the pack's order.
  sampleRound: (pack) =>
    buildChoiceRound(pack, askableWords(pack)[0], "toTarget", false),
  startDraw: startChoiceDraw,
  startPracticeDraw: (pack, _opts, itemIds) =>
    startChoicePracticeDraw(pack, itemIds),
};
