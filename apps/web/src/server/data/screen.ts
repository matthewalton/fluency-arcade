import type { ProviderId } from "@fluency-arcade/core/features/account/providers";
import type { DailyStatus } from "@fluency-arcade/core/features/daily/daily";
import { cacheLife, cacheTag } from "next/cache";

import { shownPackId } from "@/features/language/packCookie";

import { loadDailyStatus } from "../../features/daily/server/data/daily";
import { readChosenPack } from "../../features/language/server/chosenPack";
import { readMissedCount } from "../../features/wordbook/server/data/wordbookItems";
import { WORDBOOK_TAG } from "../../features/wordbook/server/wordbookPage";
import { readShownProviders } from "../socialProviders";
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
  /** Today's daily challenge in the chosen pack, for the account menu's DAILY row; null for a guest. */
  daily: DailyStatus | null;
  /** The sign-in providers shown on the sign-in panel and the account page's methods, in order. */
  shownProviders: ProviderId[];
};

/** What a page's Suspense hole reads for its screen: the chosen pack and the account. */
export type Screen = {
  /** The pack the `wd-pack` cookie names; null before a language is chosen (ADR 0011). */
  packId: string | null;
  account: ScreenAccount;
};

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

  const shownProviders = readShownProviders();

  if (!user) {
    return {
      packId,
      account: {
        user: null,
        bests: null,
        missedCount: null,
        daily: null,
        shownProviders,
      },
    };
  }

  const shown = shownPackId(packId);
  const [bests, missedCount, daily] = await Promise.all([
    loadBests(user.id, shown),
    loadMissedCount(user.id, shown),
    loadDailyStatus(user.id, shown),
  ]);

  return {
    packId,
    account: { user, bests, missedCount, daily, shownProviders },
  };
}
