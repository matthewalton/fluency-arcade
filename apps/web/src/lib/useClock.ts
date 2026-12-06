import { useSyncExternalStore } from "react";

/** How often the clock moves on: often enough for a countdown in whole minutes. */
const TICK_MS = 15_000;

function subscribe(onTick: () => void) {
  const id = window.setInterval(onTick, TICK_MS);

  return () => window.clearInterval(id);
}

/** The time, held still between ticks so React reads one value per tick. */
const tickNow = () => Math.floor(Date.now() / TICK_MS) * TICK_MS;

/**
 * The time (ms) for a countdown, moving on every 15 seconds while the page
 * is open. `serverNow` is the server's clock when it rendered the page: the
 * first render shows that, then the browser's.
 */
export function useClock(serverNow: number): number {
  return useSyncExternalStore(subscribe, tickNow, () => serverNow);
}
