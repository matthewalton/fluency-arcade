import type { WordbookTab } from "@fluency-arcade/core/features/wordbook/wordbookFilter";
import { useSyncExternalStore } from "react";

import { parseMemory, storedMemory } from "@/features/wordbook/wordbookMemory";
import type { WordbookPlace } from "@/features/wordbook/wordbookUrl";

const onStorage = (changed: () => void) => {
  window.addEventListener("storage", changed);

  return () => window.removeEventListener("storage", changed);
};

/**
 * A tab's page 1, in the search, filters and ORDER this browser remembers
 * for it (`wordbookMemory`): what its tab link leads to. The server, which
 * has no browser storage, renders the plain tab.
 */
export function useTabMemory(
  packId: string,
  tab: WordbookTab,
  tiers: readonly number[],
): WordbookPlace {
  const stored = useSyncExternalStore(
    onStorage,
    () => storedMemory(packId, tab),
    () => null,
  );
  const { filters, order } = parseMemory(stored, tab, tiers);

  return { query: { tab, order, page: 1 }, filters };
}
