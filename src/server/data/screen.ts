import { cacheLife, cacheTag } from "next/cache";

import { shownPackId } from "@/lib/packCookie";

import { readChosenPack } from "../chosenPack";
import { countMissed } from "../wordbook";
import { WORDBOOK_TAG } from "../wordbookPage";
import { loadBests } from "./bests";
import { type AccountUser, getCurrentUser } from "./user";

import "server-only";

/** What every screen gets of the player's account in its first render. */
export type ScreenAccount = {
  /** Null for a guest. */
  user: AccountUser | null;
  /** The best scores in the chosen pack, by minigame id; null for a guest (ADR 0008). */
  bests: Record<string, number> | null;
  /** How many items are missed in the chosen pack, for the account menu; null for a guest. */
  missedCount: number | null;
};

/** What a page's Suspense hole reads for its screen: the chosen pack and the account. */
export type Screen = {
  /** The pack the `wd-pack` cookie names; null before a language is chosen (ADR 0011). */
  packId: string | null;
  account: ScreenAccount;
};

const GUEST: ScreenAccount = { user: null, bests: null, missedCount: null };

/** `countMissed`, private and updated with the Wordbook when a duel is recorded. */
async function loadMissedCount(packId: string) {
  "use cache: private";
  cacheLife("minutes");
  cacheTag(WORDBOOK_TAG);

  return countMissed(packId);
}

/** The chosen pack and the signed-in player's account data, read in parallel once the session is known. */
export async function loadScreen(): Promise<Screen> {
  const [packId, user] = await Promise.all([
    readChosenPack(),
    getCurrentUser(),
  ]);

  if (!user) {
    return { packId, account: GUEST };
  }

  const shown = shownPackId(packId);
  const [bests, missedCount] = await Promise.all([
    loadBests(user.id, shown),
    loadMissedCount(shown),
  ]);

  return { packId, account: { user, bests, missedCount } };
}
