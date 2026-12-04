"use client";

import { useEffect, useState } from "react";

import { loadMissTotals } from "@/server/reads";

type Totals = Partial<Record<string, number>>;

/**
 * The account's misses per item for the items missed in one game (`game`,
 * its `startedAt`), loaded once the game is in word history (`settled`), so
 * the totals include it. Undefined while loading; null for a guest (and
 * while the session loads, `signedIn` null), who keeps none (ADR 0008).
 * A game with no miss needs none: `{}`.
 */
export function useMissTotals(
  packId: string,
  missedIds: readonly string[],
  game: number,
  signedIn: boolean | null,
  settled: boolean,
): Totals | null | undefined {
  const [loaded, setLoaded] = useState<{ game: number; totals: Totals } | null>(
    null,
  );
  const needed = signedIn === true && missedIds.length > 0;
  // The ids as one string, so the effect reruns for a new game, not a new array.
  const idsKey = missedIds.join("\u0000");

  useEffect(() => {
    if (!needed || !settled) {
      return;
    }

    let live = true;
    const load = async () => {
      // Offline: every miss counts as new.
      let totals: Totals | null = {};

      try {
        totals = await loadMissTotals(packId, idsKey.split("\u0000"));
      } catch {
        // Keeps the empty totals above.
      }

      // Null only if the session ended meanwhile: every miss counts as new.
      if (live) {
        setLoaded({ game, totals: totals ?? {} });
      }
    };

    void load();

    return () => {
      live = false;
    };
  }, [needed, settled, packId, idsKey, game]);

  if (!signedIn) {
    return signedIn === null ? undefined : null;
  }

  if (!needed) {
    return {};
  }

  return loaded?.game === game ? loaded.totals : undefined;
}
