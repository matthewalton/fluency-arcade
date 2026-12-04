import { cacheLife, cacheTag } from "next/cache";

import { shownPackId } from "@/features/language/packCookie";
import type { InterfaceLang } from "@/i18n/interfaceLang";

import {
  interfaceLangOf,
  readChosenPack,
} from "../../features/language/server/chosenPack";
import { readMissedCount } from "../../features/wordbook/server/data/wordbookItems";
import { WORDBOOK_TAG } from "../../features/wordbook/server/wordbookPage";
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
  /** The chosen pack's base language, which the interface text follows (ADR 0001). */
  interfaceLang: InterfaceLang;
  account: ScreenAccount;
};

const GUEST: ScreenAccount = { user: null, bests: null, missedCount: null };

/** `readMissedCount`, private and updated with the Wordbook when a duel is recorded. */
async function loadMissedCount(userId: string, packId: string) {
  "use cache: private";
  cacheLife("minutes");
  cacheTag(WORDBOOK_TAG);

  return readMissedCount(userId, packId);
}

/** The chosen pack and the signed-in player's account data, read in parallel once the session is known. */
export async function loadScreen(): Promise<Screen> {
  const [packId, user] = await Promise.all([
    readChosenPack(),
    getCurrentUser(),
  ]);
  const interfaceLang = interfaceLangOf(packId);

  if (!user) {
    return { packId, interfaceLang, account: GUEST };
  }

  const shown = shownPackId(packId);
  const [bests, missedCount] = await Promise.all([
    loadBests(user.id, shown),
    loadMissedCount(user.id, shown),
  ]);

  return { packId, interfaceLang, account: { user, bests, missedCount } };
}
