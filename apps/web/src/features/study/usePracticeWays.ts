import { narrowMissed } from "@fluency-arcade/core/features/wordbook/wordbookFilter";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";

import type { MissedLists } from "@/features/study/missedLists";
import { type PracticeWay, practiceWays } from "@/features/study/practiceWays";
import { useLastMissed } from "@/features/study/useLastMissed";

type CountedWay = PracticeWay & { count: number };

/** Ways with their counts from these missed lists (cut to `only`), or null while any count is missing. */
export function countedWays(
  pack: LanguagePack,
  missed: MissedLists | null,
  only: readonly string[] | null,
): CountedWay[] | null {
  const ways = practiceWays(pack, missed && narrowMissed(missed, only));

  return ways.every((w): w is CountedWay => typeof w.count === "number")
    ? ways
    : null;
}

/** Ways with their counts, from the missed lists read in the browser, or null until every count has loaded. */
export function usePracticeWays(
  pack: LanguagePack,
  userId: string,
): CountedWay[] | null {
  return countedWays(pack, useLastMissed(pack.meta.id, userId), null);
}
