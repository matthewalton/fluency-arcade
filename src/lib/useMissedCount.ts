"use client";

import { useEffect, useState } from "react";

import { countMissed } from "@/server/wordbook";

/**
 * How many items the signed-in account has missed in this pack, for the
 * account menu's Wordbook row. Loaded once per page for each account and
 * pack, not on every menu open. Null for a guest, while it loads, and offline.
 */
export function useMissedCount(
  packId: string,
  userId: string | null,
): number | null {
  const key = `${userId}\u0000${packId}`;
  const [loaded, setLoaded] = useState<{ key: string; n: number | null }>({
    key,
    n: null,
  });

  useEffect(() => {
    if (!userId) {
      return;
    }

    let live = true;
    const load = async () => {
      try {
        const n = await countMissed(packId);

        if (live) {
          setLoaded({ key, n });
        }
      } catch {
        // Offline: the Wordbook row shows no count.
      }
    };

    void load();

    return () => {
      live = false;
    };
  }, [packId, userId, key]);

  return userId && loaded.key === key ? loaded.n : null;
}
