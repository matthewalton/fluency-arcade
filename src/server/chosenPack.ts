import { cookies } from "next/headers";

import { dailyWords } from "@/game/daily";
import { knownPackId, PACK_COOKIE } from "@/lib/packCookie";
import { listPacks, loadPack } from "@/packs";

import "server-only";

/**
 * The pack the `wd-pack` cookie names; null when the player hasn't picked a
 * language in this browser yet (or the cookie names a pack that is gone). A
 * request read, so it sits behind a page's `<Suspense>`.
 */
export async function readChosenPack(): Promise<string | null> {
  const value = (await cookies()).get(PACK_COOKIE)?.value;

  return knownPackId(
    value,
    listPacks().map((p) => p.id),
  );
}

/** Whether the pack has a daily set on this UTC day; the same for every player, so cached by pack and day. */
export async function hasDailySet(packId: string, day: string) {
  "use cache";

  return dailyWords(await loadPack(packId), day).length > 0;
}
