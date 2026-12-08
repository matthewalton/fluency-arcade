import type { MissedLists } from "@fluency-arcade/core/features/study/missedLists";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";

import { type PracticeWay, practiceWays } from "@/features/study/practiceWays";
import { useLastMissed } from "@/features/study/useLastMissed";

type CountedWay = PracticeWay & { count: number };

/** Ways with their counts from these missed lists, or null while any count is missing. */
function countedWays(
  pack: LanguagePack,
  missed: MissedLists | null,
): CountedWay[] | null {
  const ways = practiceWays(pack, missed);

  return ways.every((w): w is CountedWay => typeof w.count === "number")
    ? ways
    : null;
}

/** Ways with their counts, from the missed lists read in the browser, or null until every count has loaded. */
export function usePracticeWays(
  pack: LanguagePack,
  userId: string,
): CountedWay[] | null {
  return countedWays(pack, useLastMissed(pack.meta.id, userId));
}
