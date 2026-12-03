"use client";

import { useEffect, useState } from "react";

import { countMissed } from "@/server/wordbook";

/**
 * How many items the signed-in account has missed in this pack, for the
 * account menu's Wordbook row. Loaded once per page for each account and
 * pack, not on every menu open. After a language pack switch the last count
 * stays until the new one loads, so the open menu doesn't change size. Null
 * for a guest, before the first count loads, and offline.
 */
export function useMissedCount(
  packId: string,
  userId: string | null,
): number | null {
  const [loaded, setLoaded] = useState<{
    userId: string;
    n: number | null;
  } | null>(null);

  useEffect(() => {
    if (!userId) {
      return;
    }

    let live = true;
    const load = async () => {
      try {
        const n = await countMissed(packId);

        if (live) {
          setLoaded({ userId, n });
        }
      } catch {
        // Offline: the Wordbook row shows no count.
      }
    };

    void load();

    return () => {
      live = false;
    };
  }, [packId, userId]);

  return userId && loaded?.userId === userId ? loaded.n : null;
}
