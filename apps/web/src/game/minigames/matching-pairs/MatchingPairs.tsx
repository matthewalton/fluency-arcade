import {
  matchingPairsRules,
  startMatchDraw,
} from "@fluency-arcade/core/game/minigames/matching-pairs/matchingPairsRounds";
import { HAS_CONTENT } from "@fluency-arcade/core/game/minigames/shared/content";
import { practiceWords } from "@fluency-arcade/core/game/minigames/word-strike/wordStrikeRounds";
import type { RoundDraw } from "@fluency-arcade/core/game/types";

import type { Minigame } from "../../types";
import { MatchingPairsControls } from "./MatchingPairsControls";
import {
  MatchingPairsHowTo,
  MatchingPairsPreview,
} from "./MatchingPairsShowcase";

export const matchingPairs: Minigame = {
  ...matchingPairsRules,
  usesDirection: false,
  usesDifficulty: true,
  hasContent: HAS_CONTENT["matching-pairs"],
  practiceItems: (pack, missedItemIds) =>
    practiceWords(pack, missedItemIds).map((w) => w.id),
  /** Boards of the missed words only; a board is smaller when fewer than six were missed. */
  startPracticeDraw: (pack, opts, itemIds): RoundDraw =>
    startMatchDraw(pack, practiceWords(pack, itemIds)),
  Controls: MatchingPairsControls,
  Preview: MatchingPairsPreview,
  HowTo: MatchingPairsHowTo,
};
