import { cacheLife } from "next/cache";
import { cookies } from "next/headers";

import { dailyWords, untilNextDay, utcDay } from "@/features/daily/daily";
import { knownPackId, PACK_COOKIE } from "@/features/language/packCookie";
import { type InterfaceLang, interfaceLangFor } from "@/i18n/interfaceLang";
import { getPackShell, listPacks, loadPack } from "@/packs";

import "server-only";

/** How long the choice is kept: a year, renewed each time the player picks a language. */
const YEAR_S = 365 * 24 * 60 * 60;

/**
 * Keeps `packId` in the `wd-pack` cookie for a year (ADR 0011). The browser
 * never reads it, so it is HttpOnly. Call it with a known pack id.
 */
export async function writeChosenPack(packId: string): Promise<void> {
  (await cookies()).set(PACK_COOKIE, packId, {
    maxAge: YEAR_S,
    path: "/",
    sameSite: "lax",
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
  });
}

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

/** The interface language for the chosen pack (`readChosenPack`): its base language, or the default before one is chosen (ADR 0001). */
export const interfaceLangOf = (packId: string | null): InterfaceLang =>
  interfaceLangFor(packId == null ? null : getPackShell(packId).meta.base.code);

/**
 * Whether the pack has a daily set on this UTC day; the same for every
 * player, so cached by pack and day, until that day ends.
 */
export async function hasDailySet(packId: string, day: string) {
  "use cache";
  cacheLife(untilNextDay(new Date()));

  return dailyWords(await loadPack(packId), day).length > 0;
}

/**
 * Today's UTC day, the same for every player. Cached until the day ends
 * rather than read per request, so the hub's prefetch can include its daily
 * card.
 */
// eslint-disable-next-line @typescript-eslint/require-await -- "use cache" needs an async function.
export async function currentUtcDay(): Promise<string> {
  "use cache";
  cacheLife(untilNextDay(new Date()));

  return utcDay(new Date());
}
