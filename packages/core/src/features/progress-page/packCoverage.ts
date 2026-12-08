/**
 * PACK COVERAGE (#596): how much of a pack an account has met, by tier.
 * Always as of now; it doesn't follow the Progress page's window.
 */
import type { LabelledItem } from "../wordbook/wordbookLabels.ts";

/** One tier's items still asked, how many were answered outside Typing race, and how many are SOLID. */
export type TierCoverage = {
  tier: number;
  size: number;
  seen: number;
  solid: number;
};

/**
 * Each tier of `pack`'s items (retired ones aside), easiest first, against
 * the account's labelled items (`labelItems`, which leaves Typing race out).
 */
export function packCoverage(
  pack: readonly { id: string; tier: number; retired?: boolean }[],
  items: readonly LabelledItem[],
): TierCoverage[] {
  const labels = new Map(items.map((i) => [i.itemId, i.label.label]));
  const byTier = Map.groupBy(
    pack.filter((i) => i.retired !== true),
    (i) => i.tier,
  );

  return [...byTier]
    .toSorted(([a], [b]) => a - b)
    .map(([tier, tierItems]) => ({
      tier,
      size: tierItems.length,
      seen: tierItems.filter((i) => labels.has(i.id)).length,
      solid: tierItems.filter((i) => labels.get(i.id) === "solid").length,
    }));
}
