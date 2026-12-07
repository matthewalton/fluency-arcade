import {
  clockAhead,
  type DailyStatus,
  isDailyStatus,
} from "@fluency-arcade/core/features/daily/daily";
import { queryOptions, skipToken } from "@tanstack/react-query";

import { api } from "@/features/account/api";

/** A daily status as read, with how far the server's clock was ahead of the device's (ms): the day changes by the server's. */
export type DailyRead = { status: DailyStatus; ahead: number };

/**
 * Where the signed-in account stands today in the pack's daily challenge:
 * the day's set to play, its streak and whether today's is done. Read again
 * whenever a screen asks, so a daily played on the web shows here; a daily
 * run recorded here reads it again too. Skipped for a guest, who has no
 * daily challenge (ADR 0008).
 */
export const dailyQuery = (packId: string, signedIn: boolean) =>
  queryOptions({
    queryKey: ["daily", packId],
    queryFn: signedIn
      ? async (): Promise<DailyRead> => {
          const response = await api(
            `/api/packs/${encodeURIComponent(packId)}/daily`,
          );
          const body: unknown = await response.json();

          if (!isDailyStatus(body)) {
            throw new Error("Not a daily status");
          }

          return {
            status: body,
            ahead: clockAhead(response.headers.get("Date"), Date.now()),
          };
        }
      : skipToken,
  });
