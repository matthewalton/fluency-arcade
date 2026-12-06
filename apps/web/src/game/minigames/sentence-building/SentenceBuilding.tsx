import {
  sampleSentenceRound,
  sentencesByItem,
  startSentenceDraw,
  startSentencePracticeDraw,
} from "@fluency-arcade/core/game/minigames/sentence-building/sentenceBuildingRounds";
import { HAS_CONTENT } from "@fluency-arcade/core/game/minigames/shared/content";

import type { Minigame } from "../../types";
import { SentencePlayArea } from "./SentencePlayArea";
import {
  SentenceBuildingHowTo,
  SentenceBuildingPreview,
} from "./SentenceShowcase";

export const sentenceBuilding: Minigame = {
  id: "sentence-building",
  usesDirection: false,
  usesDifficulty: true,
  hasContent: HAS_CONTENT["sentence-building"],
  sampleRound: (pack) => sampleSentenceRound(pack),
  startDraw: startSentenceDraw,
  practiceItems: (pack, missedItemIds) => {
    const byItem = sentencesByItem(pack);

    return missedItemIds.filter((id) => byItem.has(id));
  },
  startPracticeDraw: (pack, _opts, itemIds) =>
    startSentencePracticeDraw(pack, itemIds),
  PlayArea: SentencePlayArea,
  Preview: SentenceBuildingPreview,
  HowTo: SentenceBuildingHowTo,
};
