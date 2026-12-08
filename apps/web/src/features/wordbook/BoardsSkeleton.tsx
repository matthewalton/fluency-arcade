import { LABELS } from "@fluency-arcade/core/features/wordbook/itemLabel";
import { getTranslations } from "next-intl/server";

import { ChevronIcon } from "../../components/icons/ChevronIcon";
import { LABEL_CLASS, LabelMeter } from "./GroupHead";

import b from "./boards.module.css";

/** Chip widths in px, as round 52's loading board draws them. */
const CHIPS = [92, 104, 96, 74];

/**
 * FOCUS TODAY and PROGRESS while they load (round 52, loading): their
 * headings and labels in place, flat blocks where the numbers, bars, chips
 * and weak spot go, in the boards' own classes so nothing moves when they
 * arrive. Inside the Wordbook's inert skeleton.
 */
export async function BoardsSkeleton() {
  const t = await getTranslations();

  return (
    <div className={b.band}>
      <section className={`${b.board} ${b.focus}`}>
        <div className={b.boardHead}>
          <h2 className={b.title}>{t("wordbook.focus.title")}</h2>
          <span className={`${b.since} ${b.block} ${b.dueBlock}`} />
        </div>
        <div className={b.chips}>
          {CHIPS.map((width) => (
            <span
              key={width}
              className={`${b.block} ${b.chipBlock}`}
              style={{ width }}
            />
          ))}
        </div>
        <p className={b.weak}>
          <span className={b.caption}>{t("wordbook.focus.weakTitle")}</span>
          <span className={`${b.block} ${b.lineBlock}`} />
        </p>
        <span className={`${b.block} ${b.actionBlock}`} />
      </section>
      <section className={`${b.board} ${b.progress}`}>
        <div className={b.boardHead}>
          <h2 className={b.title}>{t("wordbook.progress.title")}</h2>
        </div>
        <div className={b.counts}>
          {LABELS.map((label) => (
            <span key={label} className={`${b.count} ${LABEL_CLASS[label]}`}>
              <span className={b.countName}>
                <LabelMeter label={label} />
                {t(`wordbook.labels.${label}`)}
              </span>
              <span className={`${b.block} ${b.countBlock}`} />
              {label === "due" && (
                <span className={b.tomorrow}>
                  <span className={`${b.block} ${b.tomorrowBlock}`} />
                </span>
              )}
            </span>
          ))}
        </div>
        <div className={b.charts}>
          {(["solid", "right"] as const).map((chart) => (
            <div key={chart} className={b.chart}>
              <span className={b.figcaption}>
                <span className={b.caption}>
                  {t(`wordbook.progress.${chart}`)}
                </span>
                <span className={`${b.block} ${b.valueBlock}`} />
              </span>
              <span className={`${b.block} ${b.chartBlock}`} />
            </div>
          ))}
        </div>
        <span className={b.allProgress}>
          {t("wordbook.progress.allProgress")}
          <ChevronIcon className={b.allProgressIcon} />
        </span>
      </section>
    </div>
  );
}
