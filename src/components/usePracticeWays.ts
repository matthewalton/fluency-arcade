import { type PracticeWay, practiceWays } from "@/lib/practiceWays";
import { useLastMissed } from "@/lib/useLastMissed";
import { narrowMissed } from "@/lib/wordbookFilter";
import type { LanguagePack } from "@/packs/types";

/** Ways with their counts, or null until every count has loaded. */
export function usePracticeWays(
  pack: LanguagePack,
  userId: string,
  only: readonly string[] | "loading" | null,
): (PracticeWay & { count: number })[] | null {
  const missed = useLastMissed(pack.meta.id, userId);
  const ways = practiceWays(
    pack,
    missed && narrowMissed(missed, only === "loading" ? null : only),
  );

  return ways.every(
    (w): w is PracticeWay & { count: number } => typeof w.count === "number",
  )
    ? ways
    : null;
}
