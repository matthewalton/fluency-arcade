/**
 * Word Strike's rounds: plain functions with no React, so the versus server
 * can deal and check the same rounds the solo minigame does. Relative imports
 * keep it loadable by `node --test`.
 */
import { MAX_TIER } from "../../../config/game.ts";
import { normalizeAnswer } from "../../../lib/matching.ts";
import { drawOrder } from "../../../lib/random.ts";
import { isWrongScript } from "../../../lib/script.ts";
import { askableWords, wordsUpToTier } from "../../../packs/index.ts";
import type { LanguagePack, WordItem } from "../../../packs/types.ts";
import {
  answerLang,
  langText,
  type MinigameOptions,
  type Round,
  type RoundDraw,
  type RoundRules,
  targetText,
} from "../../types.ts";

const unique = (items: string[]) =>
  items.filter((x, i) => items.indexOf(x) === i);

/**
 * Groups words by the prompt text they show. Word-class markers are kept, so
 * the verb "to sleep" (자다) and the noun "sleep" (잠) are different prompts.
 */
const promptKey = (text: string, pack: LanguagePack, lang: string) =>
  normalizeAnswer(text, pack.matching, lang, { keepWordClassMarkers: true });

/**
 * Accepted answers are gathered across the whole pack, so homographs work:
 * 눈 accepts "eye" and "snow", and "teacher" accepts 선생님 and 선생. A word's
 * reading is accepted like its written form when it is in the target's script
 * ("cat" takes 猫 or ねこ); pinyin isn't, so "cat" takes only 猫.
 */
export function acceptedTargets(pack: LanguagePack, prompt: string): string[] {
  const key = promptKey(prompt, pack, pack.meta.base.code);
  const typed = (reading: string | undefined) =>
    reading && !isWrongScript(reading, pack.meta.target.script)
      ? [reading]
      : [];

  return unique(
    (wordsByPrompt(pack).get(key) ?? []).flatMap((w) => [
      w.target,
      ...(w.targetAlt ?? []),
      ...typed(w.reading),
    ]),
  );
}

const promptGroups = new WeakMap<LanguagePack, Map<string, WordItem[]>>();

/**
 * The pack's askable words grouped by the prompts their meanings show, in pack
 * order. Built once per pack: normalising every meaning for each round made
 * dealing a round scan the whole pack.
 */
function wordsByPrompt(pack: LanguagePack): Map<string, WordItem[]> {
  let groups = promptGroups.get(pack);

  if (!groups) {
    groups = new Map();
    const lang = pack.meta.base.code;

    for (const word of askableWords(pack)) {
      for (const key of new Set(
        word.base.map((b) => promptKey(b, pack, lang)),
      )) {
        groups.set(key, [...(groups.get(key) ?? []), word]);
      }
    }

    promptGroups.set(pack, groups);
  }

  return groups;
}

/** Words that only share a reading (橋 and 箸, both はし) stay apart: the reading isn't one of the forms. */
export function acceptedBases(pack: LanguagePack, word: WordItem): string[] {
  const forms = [word.target, ...(word.targetAlt ?? [])];

  return unique(
    askableWords(pack)
      .filter(
        (w) =>
          forms.includes(w.target) ||
          (w.targetAlt ?? []).some((a) => forms.includes(a)),
      )
      .flatMap((w) => w.base),
  );
}

export function buildRound(
  pack: LanguagePack,
  opts: MinigameOptions,
  word: WordItem,
): Round {
  const { target, base } = pack.meta;
  // A Word Strike prompt is the word item itself, asked in one direction.
  const ids = {
    itemId: word.id,
    promptId: word.id,
    promptKind: opts.direction,
    tier: word.tier,
  };

  if (opts.direction === "toTarget") {
    return {
      ...ids,
      prompt: langText(base, word.base[0]),
      accepted: acceptedTargets(pack, word.base[0]),
      reveal: targetText(target, word),
      answerLang: answerLang(target),
    };
  }

  return {
    ...ids,
    prompt: targetText(target, word),
    accepted: acceptedBases(pack, word),
    reveal: langText(base, word.base.slice(0, 3).join(" / ")),
    answerLang: answerLang(base),
  };
}

/**
 * The words in the difficulty's tiers, grouped by the prompt text they show in
 * this direction: "house" (집, 주택) or 눈 (eye, snow) is one card, asked once
 * per pass through the pool. Any word of the card's answers is accepted.
 */
export function promptCards(
  pack: LanguagePack,
  opts: MinigameOptions,
): WordItem[][] {
  const lang =
    opts.direction === "toTarget" ? pack.meta.base.code : pack.meta.target.code;
  const cards = new Map<string, WordItem[]>();

  for (const word of wordsUpToTier(pack, MAX_TIER[opts.difficulty])) {
    const text = opts.direction === "toTarget" ? word.base[0] : word.target;
    const key = promptKey(text, pack, lang);

    cards.set(key, [...(cards.get(key) ?? []), word]);
  }

  return [...cards.values()];
}

/**
 * Deals rounds from a shuffled draw order of prompt cards; each round records
 * against one of its card's words. A card counts as missed if any of its words is.
 */
export function startDraw(
  pack: LanguagePack,
  opts: MinigameOptions,
): RoundDraw {
  const draw = drawOrder(promptCards(pack, opts));

  return {
    next: () => {
      const card = draw.next();

      return buildRound(
        pack,
        opts,
        card[Math.floor(Math.random() * card.length)],
      );
    },
    workIn: (missedItemIds) => {
      const missed = new Set(missedItemIds);

      draw.workIn((card) => card.some((word) => missed.has(word.id)));
    },
  };
}

/** Missed words that can still be asked, any tier. */
export function practiceWords(
  pack: LanguagePack,
  missedItemIds: readonly string[],
): WordItem[] {
  const missed = new Set(missedItemIds);

  return askableWords(pack).filter((w) => missed.has(w.id));
}

/** A practice duel deals the missed words themselves, each its own round. */
export function startPracticeDraw(
  pack: LanguagePack,
  opts: MinigameOptions,
  itemIds: readonly string[],
): RoundDraw {
  const draw = drawOrder(practiceWords(pack, itemIds));

  return {
    next: () => buildRound(pack, opts, draw.next()),
    workIn: () => {},
  };
}

/** Word Strike's rules, the same in every app: its sample round and its draw. */
export const wordStrikeRules: RoundRules = {
  id: "word-strike",
  sampleRound: (pack, opts) => buildRound(pack, opts, askableWords(pack)[0]),
  startDraw,
};
