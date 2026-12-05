import * as Sentry from "@sentry/nextjs";
import { eq } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { headers } from "next/headers";
import { cache } from "react";

import { linkedProviders, type ProviderId } from "@/features/account/providers";
import { playerLangOf } from "@/features/language/playerLang";
import type { InterfaceLang } from "@/i18n/interfaceLang";

import { giveUsername } from "../../features/account/server/usernameStore";
import { getAuth } from "../auth";
import { getDb } from "../db";
import { account, user } from "../schema";

import "server-only";

/** The signed-in player, as much of the account as the screens show. */
export type AccountUser = {
  id: string;
  name: string;
  /** The account's username, shown in the account menu (#364). */
  username: string;
  /** The **player language**: the one saved on the account, else the browser's (I SPEAK in the account menu). */
  playerLang: InterfaceLang;
  /** The sign-in methods linked to the account, in the sign-in panel's order. */
  providers: ProviderId[];
};

/** Updated when the player changes their username or player language. */
export const USER_TAG = "user";

/**
 * The signed-in player, or null for a guest. Better Auth's cookie cache
 * spares the database the session read (#238); the linked sign-in methods
 * are one more read, so the account menu opens fully drawn. Private, so a
 * page's prefetch can include it (a prerender may not wait on the database
 * outside a cache scope), kept by this browser's router for minutes like
 * the cookie cache; signing out renders the page again. An account made
 * before usernames is given one here, on its first read (#364).
 */
async function readCurrentUser(): Promise<AccountUser | null> {
  "use cache: private";
  cacheLife("minutes");
  cacheTag(USER_TAG);

  const requestHeaders = await headers();
  const session = await getAuth().api.getSession({ headers: requestHeaders });

  if (!session) {
    return null;
  }

  const { id, name } = session.user;
  const db = getDb();
  const [rows, users] = await Promise.all([
    db
      .select({ providerId: account.providerId })
      .from(account)
      .where(eq(account.userId, id)),
    db
      .select({ username: user.username, playerLang: user.playerLang })
      .from(user)
      .where(eq(user.id, id)),
  ]);
  const row = users.at(0);

  return {
    id,
    name,
    username: row?.username ?? (await giveUsername(id, name)),
    playerLang: playerLangOf(
      row?.playerLang ?? null,
      requestHeaders.get("accept-language"),
    ),
    providers: linkedProviders(rows.map((r) => r.providerId)),
  };
}

/**
 * The signed-in player for this request, read once per render. A request
 * read, so it sits behind a page's `<Suspense>`. The request's Sentry events
 * carry the account id, nothing else about the player (ADR 0020).
 */
export const getCurrentUser = cache(async () => {
  const current = await readCurrentUser();

  Sentry.setUser(current && { id: current.id });

  return current;
});
