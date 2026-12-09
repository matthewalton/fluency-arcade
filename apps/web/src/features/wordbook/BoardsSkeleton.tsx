import { LABELS } from "@fluency-arcade/core/features/wordbook/itemLabel";
import { getTranslations } from "next-intl/server";

import { ChevronIcon } from "../../components/icons/ChevronIcon";
import { DueBlock } from "./DuePractice";
import { LABEL_CLASS, LabelMeter } from "./GroupHead";

import b from "./boards.module.css";

/** Trouble word and meaning widths in px, as round 56's loading board draws them. */
const ROWS = [
  [70, 210],
  [84, 150],
  [64, 230],
  [76, 140],
  [56, 190],
] as const;

/**
 * FOCUS TODAY and PROGRESS while they load (rounds 52 and 56, loading):
 * their headings and labels in place, flat blocks where the numbers, bars,
 * PRACTISE and the trouble words go, in the boards' own classes so nothing moves when they
 * arrive. Inside the Wordbook's inert skeleton.
 */
export async function BoardsSkeleton() {
  const t = await getTranslations();

  return (
    <div className={b.band}>
      <section className={`${b.board} ${b.focus}`}>
        <div className={b.boardHead}>
          <h2 className={b.title}>{t("wordbook.focus.title")}</h2>
        </div>
        <div className={b.due}>
          <span className={`${b.caption} ${b.partTitle}`}>
            {t("wordbook.focus.dueTitle")}
          </span>
          <DueBlock />
        </div>
        <div className={b.part}>
          <span className={`${b.caption} ${b.partTitle}`}>
            {t("wordbook.focus.troubleTitle")}
          </span>
          <div className={b.troubleBox}>
            {ROWS.map(([word, meaning]) => (
              <span key={word} className={b.troubleRow}>
                <span className={b.troubleWord}>
                  <span
                    className={`${b.block} ${b.wordBlock}`}
                    style={{ width: word }}
                  />
                  <span
                    className={`${b.block} ${b.meaningBlock}`}
                    style={{ width: meaning }}
                  />
                </span>
                <span className={`${b.block} ${b.statBlock}`} />
              </span>
            ))}
          </div>
        </div>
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
