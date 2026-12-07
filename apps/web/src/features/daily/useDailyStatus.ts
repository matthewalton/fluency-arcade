import type { DailyStatus } from "@fluency-arcade/core/features/daily/daily";
import { useEffect, useState } from "react";

import { loadDailyStatus } from "../duel/history";

/** A daily challenge's status as loaded: `status` null when offline or for a guest. */
export type DailyLoad = { status: DailyStatus | null };

/**
 * A daily challenge's status at game over, loaded once `ready` (the run is
 * in word history). Undefined while it loads; `status` is null when offline
 * or for a guest, who has none.
 */
export function useDailyStatus(
  packId: string,
  ready: boolean,
): DailyLoad | undefined {
  const [loaded, setLoaded] = useState<DailyLoad | undefined>(undefined);

  useEffect(() => {
    if (!ready) {
      return;
    }

    let live = true;
    const load = async () => {
      let status: DailyStatus | null;

      try {
        status = await loadDailyStatus(packId);
      } catch {
        // Offline: the streak isn't shown this time.
        status = null;
      }

      if (live) {
        setLoaded({ status });
      }
    };

    void load();

    return () => {
      live = false;
    };
  }, [packId, ready]);

  return ready ? loaded : undefined;
}
