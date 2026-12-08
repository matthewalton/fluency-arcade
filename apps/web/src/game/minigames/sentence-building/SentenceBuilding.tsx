import {
  sentenceBuildingRules,
  sentencesByItem,
} from "@fluency-arcade/core/game/minigames/sentence-building/sentenceBuildingRounds";
import { HAS_CONTENT } from "@fluency-arcade/core/game/minigames/shared/content";

import type { Minigame } from "../../types";
import { SentencePlayArea } from "./SentencePlayArea";
import {
  SentenceBuildingHowTo,
  SentenceBuildingPreview,
} from "./SentenceShowcase";

export const sentenceBuilding: Minigame = {
  ...sentenceBuildingRules,
  usesDirection: false,
  usesDifficulty: true,
  hasContent: HAS_CONTENT["sentence-building"],
  practiceItems: (pack, missedItemIds) => {
    const byItem = sentencesByItem(pack);

    return missedItemIds.filter((id) => byItem.has(id));
  },
  PlayArea: SentencePlayArea,
  Preview: SentenceBuildingPreview,
  HowTo: SentenceBuildingHowTo,
};
