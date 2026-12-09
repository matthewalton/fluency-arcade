import { isMissedLists } from "@fluency-arcade/core/features/study/missedLists";
import { dueIdsOf, isDueCards } from "@fluency-arcade/core/game/fsrs/dueCards";
import type { PromptKind } from "@fluency-arcade/core/game/types";
import {
  type QueryClient,
  queryOptions,
  skipToken,
} from "@tanstack/react-query";

import { api } from "@/features/account/api";

const packPath = (packId: string) => `/api/packs/${encodeURIComponent(packId)}`;

/**
 * The signed-in account's due items in a solo duel's prompt kinds, most at
 * risk first (ADR 0027): the duel's draw works them in early. Skipped for a
 * guest, who has none (ADR 0008). Read again once a finished game is saved,
 * so START AGAIN draws from the due cards as it left them. Offline or a
 * failed read leaves it without data: a plain shuffle this time.
 */
export const dueQuery = (
  packId: string,
  kinds: readonly PromptKind[],
  signedIn: boolean,
) =>
  queryOptions({
    queryKey: ["due", packId],
    queryFn: signedIn
      ? async () => {
          const response = await api(`${packPath(packId)}/due`);
          const body: unknown = await response.json();

          if (!isDueCards(body)) {
            throw new Error("Not due cards");
          }

          return body;
        }
      : skipToken,
    select: (cards) => dueIdsOf(cards, kinds),
  });

/**
 * The items the signed-in account last missed in a solo duel's prompt kinds,
 * each once: a right answer to one scores a comeback, and a Wordbies run
 * works them in early. Skipped for a guest,
 * who has none (ADR 0008). Read again once a finished game is saved.
 * Offline or a failed read leaves it without data: no comebacks this time.
 */
export const missedQuery = (
  packId: string,
  kinds: readonly PromptKind[],
  signedIn: boolean,
) =>
  queryOptions({
    queryKey: ["missed", packId, kinds],
    queryFn: signedIn
      ? async () => {
          const query = kinds
            .map((kind) => `kind=${encodeURIComponent(kind)}`)
            .join("&");
          const response = await api(`${packPath(packId)}/missed?${query}`);
          const body: unknown = await response.json();

          if (!isMissedLists(body)) {
            throw new Error("Not missed lists");
          }

          return body;
        }
      : skipToken,
    select: (lists) => [...new Set(Object.values(lists).flat())],
  });

/**
 * Reads a pack's due cards and missed lists again once a game is kept, so a
 * solo duel's START AGAIN draws from them as that game left them.
 */
export async function readDuelReadsAgain(
  queryClient: QueryClient,
  packId: string,
): Promise<void> {
  await queryClient.invalidateQueries({ queryKey: ["due", packId] });
  // Every prompt kinds' missed lists in the pack: the key's prefix.
  await queryClient.invalidateQueries({ queryKey: ["missed", packId] });
}
