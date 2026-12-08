import { secondsText } from "@fluency-arcade/core/features/wordbook/rowText";
import type {
  HistorySquare,
  ItemHistory,
} from "@fluency-arcade/core/features/wordbook/wordHistory";
import { dateText } from "@fluency-arcade/core/lib/dayText";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";
import { useLocale, useTranslations } from "next-intl";

import { modeName } from "@/i18n/translator";

import { directionText } from "./wayText";

import w from "./wordbook.module.css";

const OUTCOME_CLASS = {
  correct: w.squareRight,
  wrong: w.squareWrong,
  timeout: w.squareSlow,
} as const;

/**
 * An opened row's HISTORY in the Game filter's game: its latest answers as
 * squares, oldest on the left, with the first and last day under the ends,
 * then the speed line once it has enough timed right answers.
 */
export function History({
  pack,
  history,
}: {
  pack: LanguagePack;
  history: ItemHistory;
}) {
  const t = useTranslations();
  const lang = useLocale();
  const { strip, speed } = history;
  const first = strip.at(0);
  const last = strip.at(-1);

  if (!first || !last) {
    return null;
  }

  const squareText = (s: HistorySquare) => {
    const values = {
      day: dateText(s.at, lang, t),
      game: modeName(t, s.minigame),
      outcome: t(`wordbook.outcomes.${s.outcome}`),
    };

    return s.direction
      ? t("wordbook.squareWay", {
          ...values,
          direction: directionText(t, pack, s.direction),
        })
      : t("wordbook.square", values);
  };
  const seconds = (ms: number) => secondsText(ms, t);
  // A strip played in one day names it once.
  const firstDay = dateText(first.at, lang, t);
  const lastDay = dateText(last.at, lang, t);

  return (
    <section className={w.section}>
      <h3 className={w.sectionLabel}>{t("wordbook.history")}</h3>
      <div className={w.history}>
        <ol
          className={w.strip}
          aria-label={t("wordbook.historyAria", { n: strip.length })}
        >
          {strip.map((s, i) => {
            const text = squareText(s);

            return (
              // The strip is fixed while shown; a new filter draws it anew.
              <li key={i}>
                <span
                  className={OUTCOME_CLASS[s.outcome]}
                  role="img"
                  aria-label={text}
                  title={text}
                />
              </li>
            );
          })}
        </ol>
        <p className={w.stripDays} aria-hidden="true">
          <span>{firstDay}</span>
          {lastDay !== firstDay && <span>{lastDay}</span>}
        </p>
      </div>
      {speed && (
        <p className={w.speed}>
          {t(`wordbook.speed.${speed.trend}`, {
            before: seconds(speed.beforeMs),
            now: seconds(speed.nowMs),
          })}
        </p>
      )}
    </section>
  );
}
