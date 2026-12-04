import { cacheLife } from "next/cache";
import { cookies } from "next/headers";

import { dailyWords, utcDay } from "@/features/daily/daily";
import { knownPackId, PACK_COOKIE } from "@/features/language/packCookie";
import { type InterfaceLang, interfaceLangFor } from "@/i18n/interfaceLang";
import { getPackShell, listPacks, loadPack } from "@/packs";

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

/** The interface language: the chosen pack's base language, or the default before one is chosen (ADR 0001). */
export async function readInterfaceLang(): Promise<InterfaceLang> {
  const id = await readChosenPack();

  return interfaceLangFor(id == null ? null : getPackShell(id).meta.base.code);
}

/** Whether the pack has a daily set on this UTC day; the same for every player, so cached by pack and day. */
export async function hasDailySet(packId: string, day: string) {
  "use cache";

  return dailyWords(await loadPack(packId), day).length > 0;
}

/**
 * Today's UTC day, the same for every player. Cached for minutes rather than
 * read per request, so the hub's prefetch can include its daily card: just
 * after midnight it may say yesterday for a few minutes.
 */
// eslint-disable-next-line @typescript-eslint/require-await -- "use cache" needs an async function.
export async function currentUtcDay(): Promise<string> {
  "use cache";
  cacheLife("minutes");

  return utcDay(new Date());
}
