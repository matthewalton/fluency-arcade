import type { Minigame } from "../types";
import { buildableGaps, sampleSentenceRound, sentencesByItem, startSentenceDraw, startSentencePracticeDraw } from "./sentenceBuildingRounds";
import { SentencePlayArea } from "./SentencePlayArea";
import { SentenceBuildingHowTo, SentenceBuildingPreview } from "./SentenceShowcase";

export const sentenceBuilding: Minigame = {
  id: "sentence-building",
  usesDirection: false,
  usesDifficulty: true,
  // Only gap sentences of 3 to 8 words are used.
  hasContent: (pack) => buildableGaps(pack).length > 0,
  sampleRound: (pack) => sampleSentenceRound(pack),
  startDraw: startSentenceDraw,
  practiceItems: (pack, missedItemIds) => {
    const byItem = sentencesByItem(pack);
    return missedItemIds.filter((id) => byItem.has(id));
  },
  startPracticeDraw: (pack, _opts, itemIds) => startSentencePracticeDraw(pack, itemIds),
  PlayArea: SentencePlayArea,
  Preview: SentenceBuildingPreview,
  HowTo: SentenceBuildingHowTo,
};
