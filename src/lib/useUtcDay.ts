"use client";

import { useSyncExternalStore } from "react";

import { msUntilNextDay, utcDay } from "@/game/daily";

/** How often the clock moves on: often enough for a countdown in whole minutes. */
const TICK_MS = 15_000;

function subscribe(onTick: () => void) {
  const id = window.setInterval(onTick, TICK_MS);

  return () => window.clearInterval(id);
}

/** The time, held still between ticks so React reads one value per tick. */
const tickNow = () => Math.floor(Date.now() / TICK_MS) * TICK_MS;

/**
 * The current UTC day, as a string that changes at 00:00 UTC while the page
 * is open, and the time left in it. `serverNow` is the server's clock when
 * it rendered the page: the first render shows that, then the browser's.
 */
export function useUtcDay(serverNow: number): { day: string; msLeft: number } {
  const now = useSyncExternalStore(subscribe, tickNow, () => serverNow);

  return { day: utcDay(new Date(now)), msLeft: msUntilNextDay(new Date(now)) };
}
