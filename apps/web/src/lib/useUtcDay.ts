import {
  msUntilNextDay,
  utcDay,
} from "@fluency-arcade/core/features/daily/daily";

import { useClock } from "./useClock";

/**
 * The current UTC day, as a string that changes at 00:00 UTC while the page
 * is open, and the time left in it. `serverNow` is the server's clock when
 * it rendered the page: the first render shows that, then the browser's.
 */
export function useUtcDay(serverNow: number): { day: string; msLeft: number } {
  const now = useClock(serverNow);

  return { day: utcDay(new Date(now)), msLeft: msUntilNextDay(new Date(now)) };
}
