"use client";

import { useEffect, useState } from "react";

import { loadMissed } from "../duel/history";
import { MISSED_KINDS } from "../wordbook/wordbookFilter";
import type { MissedLists } from "./missedLists";

/**
 * The signed-in account's missed items in this pack, for the Wordbook's
 * practice counts, every prompt kind in one read. Null for a guest; empty
 * until they load.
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
    const load = async () => {
      try {
        const lists = await loadMissed(packId, MISSED_KINDS);

        if (live && lists) {
          setLoaded({ key, lists });
        }
      } catch {
        // Offline: the count stays hidden and practice stays off.
      }
    };

    void load();

    return () => {
      live = false;
    };
  }, [packId, userId, key]);

  if (!userId) {
    return null;
  }

  return loaded.key === key ? loaded.lists : {};
}
