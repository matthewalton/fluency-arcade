import { findItem } from "../../packs/index.ts";
import type { LanguagePack } from "../../packs/types.ts";
import type { ItemFacts } from "./wordbookFilter.ts";

/** What the search and filters read from an item: its tier and every word that names it. */
export function itemFacts(
  pack: LanguagePack,
): (itemId: string) => ItemFacts | undefined {
  return (itemId) => {
    const item = findItem(pack, itemId);

    if (!item) {
      return undefined;
    }

    const words =
      item.kind === "word"
        ? [
            item.target,
            ...(item.targetAlt ?? []),
            ...(item.reading ? [item.reading] : []),
            ...item.base,
          ]
        : [item.target, item.base];

    return { tier: item.tier, words };
  };
}
