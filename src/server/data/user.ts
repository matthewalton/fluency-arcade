import { eq } from "drizzle-orm";
import { headers } from "next/headers";
import { cache } from "react";

import { linkedProviders, type ProviderId } from "@/lib/providers";

import { getAuth } from "../auth";
import { getDb } from "../db";
import { account } from "../schema";

import "server-only";

/** The signed-in player, as much of the account as the screens show. */
export type AccountUser = {
  id: string;
  name: string;
  /** The sign-in methods linked to the account, in the sign-in panel's order. */
  providers: ProviderId[];
};

/**
 * The signed-in player for this request, or null for a guest; read once per
 * render. Better Auth's cookie cache spares the database the session read
 * (#238); the linked sign-in methods are one more read, so the account menu
 * opens fully drawn. A request read, so it sits behind a page's `<Suspense>`.
 */
export const getCurrentUser = cache(async (): Promise<AccountUser | null> => {
  const session = await getAuth().api.getSession({ headers: await headers() });

  if (!session) {
    return null;
  }

  const rows = await getDb()
    .select({ providerId: account.providerId })
    .from(account)
    .where(eq(account.userId, session.user.id));

  return {
    id: session.user.id,
    name: session.user.name,
    providers: linkedProviders(rows.map((r) => r.providerId)),
  };
});
