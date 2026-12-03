"use client";

import { pickRound } from "../matchBoard";
import type { Minigame, RoundDraw } from "../types";
import { HAS_CONTENT } from "./content";
import { MatchingPairsControls } from "./MatchingPairsControls";
import { boardRound, matchPool, startMatchDraw } from "./matchingPairsRounds";
import {
  MatchingPairsHowTo,
  MatchingPairsPreview,
  sampleMatchBoard,
} from "./MatchingPairsShowcase";
import { practiceWords } from "./wordStrikeRounds";

export const matchingPairs: Minigame = {
  id: "matching-pairs",
  usesDirection: true,
  usesDifficulty: true,
  hasContent: HAS_CONTENT["matching-pairs"],
  sampleRound: (pack, opts) =>
    boardRound(pack, opts, sampleMatchBoard(pack, opts)),
  startDraw: (pack, opts): RoundDraw =>
    startMatchDraw(pack, opts, matchPool(pack, opts)),
  practiceItems: (pack, missedItemIds) =>
    practiceWords(pack, missedItemIds).map((w) => w.id),
  /** Boards of the missed words only; a board is smaller when fewer than six were missed. */
  startPracticeDraw: (pack, opts, itemIds): RoundDraw =>
    startMatchDraw(pack, opts, practiceWords(pack, itemIds)),
  pickRound,
  Controls: MatchingPairsControls,
  Preview: MatchingPairsPreview,
  HowTo: MatchingPairsHowTo,
};
