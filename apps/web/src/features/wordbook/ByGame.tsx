import {
  answerHeight,
  type GameRow,
  typicalMs,
} from "@fluency-arcade/core/features/wordbook/gameRows";
import { secondsText } from "@fluency-arcade/core/features/wordbook/rowText";
import { gameWayText } from "@fluency-arcade/core/features/wordbook/wayText";
import type { HistorySquare } from "@fluency-arcade/core/features/wordbook/wordHistory";
import { dayDateText } from "@fluency-arcade/core/lib/dayText";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";
import { useLocale, useTranslations } from "next-intl";
import type { CSSProperties } from "react";

import c from "./wordCard.module.css";

/** The chart's guide lines, at these answer times. */
const GUIDES_MS = [2000, 3000];

/**
 * BY GAME: one row per game and direction with its count, a dot chart of its
 * latest answers (a right answer's dot as high as its time, misses as ✕ along
 * the top) and its typical speed, then the chart's key.
 */
export function ByGame({
  pack,
  games,
}: {
  pack: LanguagePack;
  /** At least one row. */
  games: GameRow[];
}) {
  const t = useTranslations();
  const lang = useLocale();
  const times = games.flatMap((g) => g.strip.map((s) => s.at.getTime()));
  const shown = times.length;

  return (
    <>
      <section className={c.byGame}>
        <h3 className={c.byGameHead}>
          <span>{t("wordbook.card.byGame")}</span>
          {shown > 0 && (
            <span className={c.span} aria-hidden="true">
              <span>{dayDateText(new Date(Math.min(...times)), lang, t)}</span>
              <span>{t("wordbook.card.lastAnswers", { n: shown })}</span>
              <span>{dayDateText(new Date(Math.max(...times)), lang, t)}</span>
            </span>
          )}
          <span className={c.typicalHead} aria-hidden="true">
            {t("wordbook.card.typical")}
          </span>
        </h3>
        <ul className={c.games}>
          {games.map((g) => (
            <li
              key={`${g.minigame}:${g.direction ?? ""}`}
              className={`${c.game} ${g.weak ? c.weak : ""}`}
            >
              <span className={c.gameName}>
                <span className={c.way}>{gameWayText(t, pack.meta, g)}</span>
                <span className={c.count}>
                  {t(
                    g.weak
                      ? "wordbook.card.gameCountWeak"
                      : "wordbook.card.gameCount",
                    { right: g.right, total: g.total },
                  )}
                </span>
              </span>
              <DotChart strip={g.strip} />
              <span className={c.typical}>
                <span className={c.typicalValue}>
                  {secondsText(typicalMs(g.strip), t)}
                </span>
                <span className={c.typicalLabel}>
                  {t("wordbook.card.typical")}
                </span>
              </span>
            </li>
          ))}
        </ul>
      </section>
      <p className={c.key}>
        <span className={c.keyItem}>
          <span className={`${c.swatch} ${c.swatchRight}`} />
          {t("wordbook.card.keyRight")}
        </span>
        <span className={c.keyItem}>
          <span className={`${c.swatch} ${c.swatchWrong}`} />
          {t("wordbook.outcomes.wrong")}
        </span>
        <span className={c.keyItem}>
          <span className={`${c.swatch} ${c.swatchSlow}`} />
          {t("wordbook.outcomes.timeout")}
        </span>
      </p>
    </>
  );
}

/** One row's answers, oldest on the left, spread evenly across the chart. */
function DotChart({ strip }: { strip: HistorySquare[] }) {
  const t = useTranslations();
  const lang = useLocale();
  const nameOf = (s: HistorySquare) =>
    s.outcome === "correct" && s.answerMs !== null
      ? t("wordbook.card.dotRight", { time: secondsText(s.answerMs, t) })
      : t(`wordbook.outcomes.${s.outcome}`);
  const answers = new Intl.ListFormat(lang, { type: "unit" }).format(
    strip.map(nameOf),
  );

  return (
    <div
      className={c.chart}
      role="img"
      aria-label={t("wordbook.card.chartAria", { n: strip.length, answers })}
    >
      {GUIDES_MS.map((ms) => (
        <span
          key={ms}
          className={c.guide}
          style={{ "--y": answerHeight(ms) } as CSSProperties}
        >
          {t("wordbook.seconds", { n: ms / 1000 })}
        </span>
      ))}
      <span className={c.dots}>
        {strip.map((s, i) => {
          const x = strip.length === 1 ? 50 : (100 * i) / (strip.length - 1);
          const right = s.outcome === "correct";

          return (
            <svg
              // The strip is fixed while shown; two answers can share a time.
              key={i}
              viewBox="0 0 5 5"
              shapeRendering="crispEdges"
              className={
                right
                  ? c.dot
                  : `${c.miss} ${s.outcome === "wrong" ? c.missWrong : c.missSlow}`
              }
              style={
                {
                  "--x": `${String(x)}%`,
                  "--y": answerHeight(s.answerMs ?? 0),
                } as CSSProperties
              }
            >
              <title>{nameOf(s)}</title>
              {right ? (
                <>
                  <path fill="var(--ink)" d={DOT} />
                  <path fill="var(--player)" d="M1 1h3v3h-3z" />
                </>
              ) : (
                <path fill="currentColor" d={CROSS} />
              )}
            </svg>
          );
        })}
      </span>
    </div>
  );
}

/** A right answer: a round pixel dot (its ink edge; the fill sits inside). */
const DOT = "M1 0h3v1h1v3h-1v1h-3v-1h-1v-3h1z";
const CROSS =
  "M0 0h1v1h-1zM4 0h1v1h-1zM1 1h1v1h-1zM3 1h1v1h-1zM2 2h1v1h-1zM1 3h1v1h-1zM3 3h1v1h-1zM0 4h1v1h-1zM4 4h1v1h-1z";
