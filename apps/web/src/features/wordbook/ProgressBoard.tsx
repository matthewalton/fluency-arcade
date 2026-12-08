"use client";

import {
  type Label,
  LABELS,
} from "@fluency-arcade/core/features/wordbook/itemLabel";
import type { WordbookBoards } from "@fluency-arcade/core/features/wordbook/wordbook";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useId } from "react";

import { ChevronIcon } from "../../components/icons/ChevronIcon";
import { progressHref } from "../progress-page/progressUrl";
import { LABEL_CLASS, LabelMeter } from "./GroupHead";
import { ProgressCharts } from "./ProgressCharts";
import { groupAnchor } from "./wordbookUrl";

import b from "./boards.module.css";

/**
 * PROGRESS (board Wb52Progress): one count per label in the list's order,
 * each a link to its group while it has items, over the SOLID ITEMS and RIGHT ANSWERS charts.
 * In the account's first week, a line takes the charts' place. ALL PROGRESS
 * under them opens the Progress page (board Pg53Entry). Under the DUE count,
 * how many items come due tomorrow (#603).
 */
export function ProgressBoard({
  counts,
  tomorrow,
  weeks,
}: {
  counts: Record<Label, number>;
  /** Items coming due tomorrow, following the search and filters; null while they load. */
  tomorrow: number | null;
  weeks: WordbookBoards["weeks"];
}) {
  const t = useTranslations();
  const id = useId();
  const firstWeek = weeks.length <= 1;

  return (
    <section aria-labelledby={id} className={`${b.board} ${b.progress}`}>
      <div className={b.boardHead}>
        <h2 id={id} className={b.title}>
          {t("wordbook.progress.title")}
        </h2>
        <span className={b.since}>
          {firstWeek
            ? t("wordbook.progress.firstWeek")
            : t("wordbook.progress.weeks", { n: weeks.length })}
        </span>
      </div>
      <div className={b.counts}>
        {LABELS.map((label) => (
          <LabelCount
            key={label}
            label={label}
            n={counts[label]}
            tomorrow={tomorrow}
          />
        ))}
      </div>
      {firstWeek ? (
        <p className={`${b.text} ${b.muted}`}>
          {t("wordbook.progress.firstWeekBody")}
        </p>
      ) : (
        <ProgressCharts weeks={weeks} />
      )}
      <Link href={progressHref("4w")} className={b.allProgress}>
        {t("wordbook.progress.allProgress")}
        <ChevronIcon className={b.allProgressIcon} />
      </Link>
    </section>
  );
}

/**
 * One label's count, a link to its group while it has items. DUE's always
 * keeps the line under it, so nothing moves: "+n TOMORROW", empty at 0, a
 * block while `tomorrow` loads (null). Other labels leave `tomorrow` unused.
 */
function LabelCount({
  label,
  n,
  tomorrow,
}: {
  label: Label;
  n: number;
  tomorrow: number | null;
}) {
  const t = useTranslations();
  const name = t(`wordbook.labels.${label}`);
  const className = `${b.count} ${LABEL_CLASS[label]}`;

  const inner = (
    <>
      <span className={b.countName}>
        <LabelMeter label={label} />
        {name}
      </span>
      <span className={b.countN}>{n}</span>
      {label === "due" && (
        <span className={b.tomorrow}>
          {tomorrow === null ? (
            <span className={`${b.block} ${b.tomorrowBlock}`} />
          ) : (
            tomorrow > 0 && t("wordbook.progress.tomorrow", { n: tomorrow })
          )}
        </span>
      )}
    </>
  );

  // A label with no items has no group to jump to.
  if (n === 0) {
    return <span className={className}>{inner}</span>;
  }

  return (
    <a
      href={`#${groupAnchor(label)}`}
      className={className}
      aria-label={
        label === "due" && tomorrow
          ? t("wordbook.progress.dueTomorrowAria", { n, tomorrow })
          : t("wordbook.progress.countAria", { n, label: name.toLowerCase() })
      }
    >
      {inner}
    </a>
  );
}
