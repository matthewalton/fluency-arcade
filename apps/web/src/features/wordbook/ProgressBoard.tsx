"use client";

import {
  type Label,
  LABELS,
} from "@fluency-arcade/core/features/wordbook/itemLabel";
import type { WordbookBoards } from "@fluency-arcade/core/features/wordbook/wordbook";
import { useTranslations } from "next-intl";
import { useId } from "react";

import { LABEL_CLASS, LabelMeter } from "./GroupHead";
import { ProgressCharts } from "./ProgressCharts";
import { groupAnchor } from "./wordbookUrl";

import b from "./boards.module.css";

/**
 * PROGRESS (board Wb52Progress): one count per label in the list's order,
 * each a link to its group while it has items, over the SOLID ITEMS and RIGHT ANSWERS charts.
 * In the account's first week, a line takes the charts' place.
 */
export function ProgressBoard({
  counts,
  weeks,
}: {
  counts: Record<Label, number>;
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
        {LABELS.map((label) => {
          const name = t(`wordbook.labels.${label}`);

          const inner = (
            <>
              <span className={b.countName}>
                <LabelMeter label={label} />
                {name}
              </span>
              <span className={b.countN}>{counts[label]}</span>
            </>
          );

          // A label with no items has no group to jump to.
          return counts[label] > 0 ? (
            <a
              key={label}
              href={`#${groupAnchor(label)}`}
              className={`${b.count} ${LABEL_CLASS[label]}`}
              aria-label={t("wordbook.progress.countAria", {
                n: counts[label],
                label: name.toLowerCase(),
              })}
            >
              {inner}
            </a>
          ) : (
            <span key={label} className={`${b.count} ${LABEL_CLASS[label]}`}>
              {inner}
            </span>
          );
        })}
      </div>
      {firstWeek ? (
        <p className={`${b.text} ${b.muted}`}>
          {t("wordbook.progress.firstWeekBody")}
        </p>
      ) : (
        <ProgressCharts weeks={weeks} />
      )}
    </section>
  );
}
