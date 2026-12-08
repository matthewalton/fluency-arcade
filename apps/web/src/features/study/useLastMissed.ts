import type { MissedLists } from "@fluency-arcade/core/features/study/missedLists";
import { MISSED_KINDS } from "@fluency-arcade/core/features/wordbook/wordbookFilter";
import { useEffect, useState } from "react";

import { loadMissedOrOffline } from "../duel/history";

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
      // Offline (undefined): the count stays hidden and practice stays off.
      const lists = await loadMissedOrOffline(packId, MISSED_KINDS);

      if (live && lists) {
        setLoaded({ key, lists });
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
