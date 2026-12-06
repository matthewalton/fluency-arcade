import type { Translator } from "@/i18n/translator";

import { DuelSkeleton } from "../duel/DuelSkeleton";

/**
 * The daily challenge while its page or the pack's words load: the duel's
 * frame under DAILY, its board saying LOADING until today's items arrive.
 * The page's fallback and `DailyScreen` show the same one, so it stays until
 * the words arrive.
 */
export function DailySkeleton({ t }: { t: Translator }) {
  return <DuelSkeleton t={t} plate={t("daily.tag")} />;
}
