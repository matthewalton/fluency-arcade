import { headers } from "next/headers";

import { playerLangOf } from "@/features/language/playerLang";
import type { InterfaceLang } from "@/i18n/interfaceLang";
import { getCurrentUser } from "@/server/data/user";

import "server-only";

/**
 * The **player language** for this request: the account's (saved, else its
 * browser's), or a guest's browser's `Accept-Language`. A request read, so it
 * sits behind a page's `<Suspense>`.
 */
export async function readPlayerLang(): Promise<InterfaceLang> {
  const [user, requestHeaders] = await Promise.all([
    getCurrentUser(),
    headers(),
  ]);

  return (
    user?.playerLang ??
    playerLangOf(null, requestHeaders.get("accept-language"))
  );
}
