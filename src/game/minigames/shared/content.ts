import { MATCH, RULES } from "../../../config/game.ts";
import { askableGaps, askableWords } from "../../../packs/index.ts";
import type { LanguagePack } from "../../../packs/types.ts";
import { buildableGaps } from "../sentence-building/sentenceBuildingRounds.ts";
import type { MinigameId } from "./ids.ts";

/**
 * Whether the pack has anything for each minigame to ask; its card hides
 * otherwise. Plain functions, so a server page can tell which minigames a
 * pack supports without loading their components. In the minigame list's
 * order (`MINIGAMES`), which Stik's not-tried-yet tip follows.
 */
export const HAS_CONTENT = {
  "word-strike": (pack) => askableWords(pack).length > 0,
  "gap-guard": (pack) => askableGaps(pack).length > 0,
  // Enough words for the right option and the wrong ones.
  "multiple-choice": (pack) => askableWords(pack).length >= RULES.choiceOptions,
  // Only gap sentences of 3 to 8 words are used.
  "sentence-building": (pack) => buildableGaps(pack).length > 0,
  "matching-pairs": (pack) => askableWords(pack).length >= MATCH.pairsPerBoard,
  // WORDS is the default text; SENTENCES falls back to words without gap sentences.
  "typing-race": (pack) => askableWords(pack).length > 0,
  // Multiple choice's options; whether a voice speaks the language is known only in the browser.
  listening: (pack) => askableWords(pack).length >= RULES.choiceOptions,
} as const satisfies Record<MinigameId, (pack: LanguagePack) => boolean>;
