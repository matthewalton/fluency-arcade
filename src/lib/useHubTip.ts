"use client";

import { useEffect, useState } from "react";

import { utcDay } from "@/game/daily";
import { loadHubTip } from "@/server/coach";

import { type CoachTip, hubTip } from "./coachTip";
import type { Account } from "./useAccount";

/**
 * Stik's tip on the hub: the guest tip for a guest, or the one picked from
 * the account's stats in this pack. Null until the session or the stats
 * have loaded.
 */
export function useHubTip(account: Account, packId: string): CoachTip | null {
  const userId = account.user?.id ?? null;
  const key = `${userId}\u0000${packId}`;
  const [loaded, setLoaded] = useState<{ key: string; tip: CoachTip } | null>(
    null,
  );

  useEffect(() => {
    if (!userId) {
      return;
    }

    let live = true;
    const load = async () => {
      let tip: CoachTip;

      try {
        // Null only if the session ended meanwhile: no stats to coach from.
        tip = (await loadHubTip(packId)) ?? { kind: "nudge" };
      } catch {
        // Offline: Stik gives the general nudge instead.
        tip = { kind: "nudge" };
      }

      if (live) {
        setLoaded({ key, tip });
      }
    };

    void load();

    return () => {
      live = false;
    };
  }, [userId, packId, key]);

  if (account.pending) {
    return null;
  }

  if (!userId) {
    return hubTip(null, utcDay(new Date()));
  }

  return loaded?.key === key ? loaded.tip : null;
}
