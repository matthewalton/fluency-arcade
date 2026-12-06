import { langText } from "@fluency-arcade/core/game/types";
import { findItem } from "@fluency-arcade/core/packs/index";
import Link from "next/link";
import { useTranslations } from "next-intl";

import { weekLine, type WeekTip } from "@/features/coach/weekSummary";
import type { MissedLists } from "@/features/study/missedLists";

import { buttonClass } from "../../components/ui/Button";
import { CoachBubble } from "../coach/CoachBubble";
import { PracticeMissed } from "../study/PracticeMissed";
import { useBook } from "./useBook";

import c from "../coach/coach.module.css";

/**
 * Stik's weekly summary over the Wordbook's tabs (round 33, Wordbook option
 * A, spoken): two short sentences about the week, then PRACTISE MISSED WORDS,
 * or a welcome with PLAY for an account with no stats yet.
 */
export function WordbookCoach({
  tip,
  missed,
  only,
}: {
  /** Read with the page. */
  tip: WeekTip;
  /** The account's missed items, read with the page; null for a failed read. */
  missed: MissedLists | null;
  /** The filtered MISSED items practice takes; see `PracticeMissed`. */
  only: readonly string[] | "loading" | null;
}) {
  const t = useTranslations();

  const { pack } = useBook();
  const text = weekLine(
    tip,
    (itemId) => {
      const item = findItem(pack, itemId);

      return item ? langText(pack.meta.target, item.target) : null;
    },
    t,
  );
  const quiet = tip.kind === "week" && !tip.missed;

  return (
    <CoachBubble
      line={{
        tip,
        pose: tip.kind === "welcome" ? "wave" : quiet ? "cheer" : "idle",
        text,
      }}
      className={`${c.week} ${c.strip}`}
      action={
        tip.kind === "welcome" ? (
          <Link href="/play" className={buttonClass(undefined, "primary")}>
            {t("coach.play")}
          </Link>
        ) : (
          <PracticeMissed pack={pack} missed={missed} only={only} />
        )
      }
    />
  );
}
