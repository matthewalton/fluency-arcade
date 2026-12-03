"use client";

import { useEffect, useState } from "react";

import type { PromptKind } from "@/game/types";

import { loadMissed } from "./history";
import { MISSED_KINDS } from "./wordbookFilter";

/** The account's missed items (ids) per prompt kind; a kind is missing until it loads. */
export type MissedLists = Partial<Record<PromptKind, string[]>>;

/**
 * The signed-in account's missed items in this pack, for the Wordbook's
 * practice counts. Null for a guest.
 */
export function useLastMissed(
  packId: string,
  userId: string | null,
): MissedLists | null {
  const key = `${userId}\u0000${packId}`;
  const [loaded, setLoaded] = useState<{ key: string; lists: MissedLists }>({
    key,
    lists: {},
  });

  useEffect(() => {
    if (!userId) {
      return;
    }

    let live = true;
    const load = async (kind: (typeof MISSED_KINDS)[number]) => {
      try {
        const itemIds = await loadMissed(packId, kind);

        if (!live || !itemIds) {
          return;
        }

        setLoaded((prev) => ({
          key,
          lists: { ...(prev.key === key ? prev.lists : {}), [kind]: itemIds },
        }));
      } catch {
        // Offline: the count stays hidden and practice stays off.
      }
    };

    for (const kind of MISSED_KINDS) {
      void load(kind);
    }

    return () => {
      live = false;
    };
  }, [packId, userId, key]);

  if (!userId) {
    return null;
  }

  return loaded.key === key ? loaded.lists : {};
}
