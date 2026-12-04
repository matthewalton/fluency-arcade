/**
 * Gap Guard's rounds: plain functions with no React, so the versus server can
 * deal and check the same rounds the solo minigame does. Relative imports
 * keep it loadable by `node --test`.
 */
import { MAX_TIER } from "../../../config/game.ts";
import { strings } from "../../../i18n/strings.ts";
import { drawOrder } from "../../../lib/random.ts";
import { gapsUpToTier, itemTier } from "../../../packs/index.ts";
import {
  GAP_MARKER,
  type GapPrompt,
  type LanguagePack,
} from "../../../packs/types.ts";
import {
  answerLang,
  type Difficulty,
  langText,
  type Round,
  type RoundDraw,
} from "../../types.ts";

/** A gap sentence as a round, with its options shown in the order given. */
export function buildGapRound(
  pack: LanguagePack,
  gap: GapPrompt,
  options: readonly string[],
): Round {
  const { target, base } = pack.meta;
  const [before, after = ""] = gap.sentence.split(GAP_MARKER);

  return {
    itemId: gap.tests,
    promptId: gap.id,
    promptKind: "gap",
    tier: itemTier(pack, gap.tests),
    hint: strings.hintFillGap,
    prompt: langText(target, gap.sentence),
    gap: { before, after },
    translation: langText(base, gap.translation),
    accepted: [gap.answer],
    reveal: langText(target, gap.answer),
    answerLang: answerLang(target),
    options: options.slice(),
  };
}

/** The askable gap sentences whose tested item is within the difficulty. */
export const gapPool = (
  pack: LanguagePack,
  difficulty: Difficulty,
): GapPrompt[] => gapsUpToTier(pack, MAX_TIER[difficulty]);

/** These gap sentences for each item they test. */
export function gapsByItem(
  gaps: readonly GapPrompt[],
): Map<string, GapPrompt[]> {
  const byItem = new Map<string, GapPrompt[]>();

  for (const gap of gaps) {
    byItem.set(gap.tests, [...(byItem.get(gap.tests) ?? []), gap]);
  }

  return byItem;
}

/** A duel over these gap sentences in a shuffled draw order; missed items are worked in early. */
export function startGapDraw(
  pool: readonly GapPrompt[],
  build: (gap: GapPrompt) => Round,
): RoundDraw {
  const draw = drawOrder(pool);

  return {
    next: () => build(draw.next()),
    workIn: (missedItemIds) => {
      const missed = new Set(missedItemIds);

      draw.workIn((gap) => missed.has(gap.tests));
    },
  };
}

/** A practice duel deals the missed items in a shuffled draw order, each as one of its gap sentences. */
export function startGapPracticeDraw(
  byItem: ReadonlyMap<string, readonly GapPrompt[]>,
  itemIds: readonly string[],
  build: (gap: GapPrompt) => Round,
): RoundDraw {
  const draw = drawOrder(
    itemIds.flatMap((id) => {
      const gaps = byItem.get(id);

      return gaps ? [gaps] : [];
    }),
  );

  return {
    next: () => {
      const gaps = draw.next();

      return build(gaps[Math.floor(Math.random() * gaps.length)]);
    },
    workIn: () => {},
  };
}
