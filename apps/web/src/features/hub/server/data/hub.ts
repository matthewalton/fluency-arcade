import type { DailyStatus } from "@fluency-arcade/core/features/daily/daily";
import { cacheLife } from "next/cache";

import type { CoachTip } from "@/features/coach/coachTip";
import { shownPackId } from "@/features/language/packCookie";

import { getCurrentUser } from "../../../../server/data/user";
import { loadHubTip } from "../../../coach/server/data/coach";
import { loadDailyStatus } from "../../../daily/server/data/daily";
import { readChosenPack } from "../../../language/server/chosenPack";

import "server-only";

/** What the hub shows of the account besides its top bar. */
export type HubData = {
  /** Whether an account is signed in: VERSUS opens for one, and is locked for a guest (#519). */
  signedIn: boolean;
  /** Null for a guest, who has no streak (ADR 0008). */
  daily: DailyStatus | null;
  tip: CoachTip;
  /** The server's clock (ms) as it rendered the hub: the daily card's countdown, and the coach's key for a new render. */
  now: number;
};

/**
 * The server's clock, read in a cache scope (a prerender for a prefetch may
 * not read the time outside one). Only hydration reads it, and a fresh page
 * load reads it again, so it may live as long as the hub's other data: a
 * shorter life would cut the browser's cache window for the whole hub (the
 * route keeps its shortest). The browser's clock takes over once the hub is up.
 */
// eslint-disable-next-line @typescript-eslint/require-await -- "use cache" needs an async function.
export async function readNow(): Promise<number> {
  "use cache: private";
  cacheLife("minutes");

  return Date.now();
}

/** The hub's daily status and Stik's tip for the chosen pack, read in parallel. */
export async function loadHub(): Promise<HubData> {
  const [chosen, user] = await Promise.all([
    readChosenPack(),
    getCurrentUser(),
  ]);
  const packId = shownPackId(chosen);
  const userId = user?.id ?? null;
  const [daily, tip, now] = await Promise.all([
    userId ? loadDailyStatus(userId, packId) : null,
    loadHubTip(userId, packId),
    readNow(),
  ]);

  return { signedIn: userId != null, daily, tip, now };
}
