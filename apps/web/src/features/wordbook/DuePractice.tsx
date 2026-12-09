"use client";

import { PRACTICE_MIN_MISSED } from "@fluency-arcade/core/config/game";
import {
  askableIn,
  type DueItem,
  duePractice,
  practiceMinutes,
} from "@fluency-arcade/core/features/wordbook/dueToday";
import { focusPractice } from "@fluency-arcade/core/features/wordbook/focusKindName";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useId } from "react";

import { startPractice } from "@/features/study/practiceLink";

import { Button } from "../../components/ui/Button";
import { useBook } from "./useBook";
import { playIcon } from "./WordbookIcons";

import b from "./boards.module.css";
import w from "./wordbook.module.css";

/** DUE TODAY's numbers, following the search and filters. */
export type DueNow = {
  /** The DUE count. */
  count: number;
  /** The due tomorrow count. */
  tomorrow: number;
  /** The DUE items, lowest recall chance first. */
  items: DueItem[];
};

/** Where PRACTISE goes while its numbers load, its size. */
export function DueBlock() {
  return <span className={`${b.block} ${b.dueBlock}`} />;
}

/**
 * DUE TODAY: PRACTISE N DUE starts a practice duel over the DUE items
 * (`duePractice`), with about how long it takes and the due tomorrow count
 * under it. Under `PRACTICE_MIN_MISSED` items it can ask, the disabled block
 * says why.
 */
export function DuePractice({
  due,
  answerMs,
}: {
  /** Null while the matches load. */
  due: DueNow | null;
  /** The account's average answer time. */
  answerMs: number;
}) {
  const t = useTranslations();
  const { pack } = useBook();
  const id = useId();

  return (
    <div role="group" aria-labelledby={id} className={b.due}>
      <h3 id={id} className={`${b.caption} ${b.partTitle}`}>
        {t("wordbook.focus.dueTitle")}
      </h3>
      {due ? (
        <Practise
          due={due}
          pick={duePractice(due.items, (kind, ids) =>
            askableIn(pack, kind, ids),
          )}
          answerMs={answerMs}
        />
      ) : (
        <DueBlock />
      )}
    </div>
  );
}

function Practise({
  due,
  pick,
  answerMs,
}: {
  due: DueNow;
  pick: ReturnType<typeof duePractice>;
  answerMs: number;
}) {
  const t = useTranslations();
  const n = pick.itemIds.length;
  const { tomorrow } = due;

  if (n < PRACTICE_MIN_MISSED) {
    const values = { n, need: PRACTICE_MIN_MISSED, tomorrow };

    return (
      <Button
        className={b.dueOff}
        disabled
        aria-label={t("wordbook.focus.dueOffAria", values)}
      >
        <span className={b.practiseText}>
          <span className={b.practiseName}>{t("wordbook.focus.practise")}</span>
          <span className={b.dueOffLine}>
            {t("wordbook.focus.dueOff", values)}
          </span>
        </span>
      </Button>
    );
  }

  const min = practiceMinutes(n, answerMs);

  return (
    <Link
      href="/play"
      onNavigate={() => startPractice(focusPractice(pick.kind), pick.itemIds)}
      className={`${w.gold} ${b.practise}`}
      aria-label={t("wordbook.focus.practiseDueAria", {
        n: due.count,
        min,
        tomorrow,
      })}
    >
      {playIcon}
      <span className={b.practiseText}>
        <span className={b.practiseName}>
          {t("wordbook.focus.practiseDue", { n: due.count })}
        </span>
        <span className={b.practiseMeta}>
          {t("wordbook.focus.dueMeta", { min, tomorrow })}
        </span>
      </span>
    </Link>
  );
}
