"use client";

import { useEffect, useState } from "react";

import { type DailyStatus, msUntilNextDay, utcDay } from "@/game/daily";

import { loadDailyStatus } from "./history";

/**
 * The account's daily challenge status for a pack, loaded again when the UTC
 * day changes. Undefined while loading; null for a guest. `userId` is null
 * for a guest and while the session loads.
 */
export function useDaily(
  userId: string | null,
  packId: string,
  today: string,
): DailyStatus | null | undefined {
  const key = `${userId}:${packId}:${today}`;
  const [loaded, setLoaded] = useState<{
    key: string;
    status: DailyStatus | null;
  } | null>(null);

  useEffect(() => {
    if (!userId) {
      return;
    }

    let live = true;
    const load = async () => {
      try {
        const status = await loadDailyStatus(packId);

        if (live) {
          setLoaded({ key, status });
        }
      } catch {
        // Offline: the card shows no streak until the next visit.
      }
    };

    void load();

    return () => {
      live = false;
    };
  }, [userId, packId, key]);

  if (!userId) {
    return null;
  }

  return loaded?.key === key ? loaded.status : undefined;
}

/** The current UTC day, as a string that changes at 00:00 UTC while the page is open. */
export function useUtcDay(): { day: string; msLeft: number } {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 15_000);

    return () => window.clearInterval(id);
  }, []);

  return { day: utcDay(new Date(now)), msLeft: msUntilNextDay(new Date(now)) };
}
