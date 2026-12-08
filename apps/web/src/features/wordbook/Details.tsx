import { whyText } from "@fluency-arcade/core/features/wordbook/labelText";
import {
  percent,
  secondsText,
} from "@fluency-arcade/core/features/wordbook/rowText";
import type {
  GroupedEntry,
  WordbookDetail,
  WordbookEntry,
} from "@fluency-arcade/core/features/wordbook/wordbook";
import {
  type GameFilter,
  longestRun,
} from "@fluency-arcade/core/features/wordbook/wordbookFilter";
import { langText, type PromptKind } from "@fluency-arcade/core/game/types";
import { dateText } from "@fluency-arcade/core/lib/dayText";
import type {
  LanguageInfo,
  LanguagePack,
} from "@fluency-arcade/core/packs/types";
import { useLocale, useTranslations } from "next-intl";

import { LangSpan } from "../../components/LangSpan";
import { useRevealOpen } from "./useRevealOpen";

import w from "./wordbook.module.css";

const METER_SQUARES = 5;

/** The language a prompt kind's answer is given in. */
type LanguageOf = (kind: PromptKind) => LanguageInfo;

/**
 * An opened row: the WHY line for its label, then its stats: right answers
 * by prompt kind, the item's stats, and the wrong answers given. It opens once the round log's part (`detail`) has
 * arrived or failed, so it opens at its final height and never grows.
 */
export function Details({
  id,
  pack,
  entry,
  at,
  game,
  detail,
}: {
  id: string;
  pack: LanguagePack;
  entry: GroupedEntry;
  /** When the labels were worked out, which the WHY line counts from. */
  at: Date;
  game: GameFilter;
  detail: WordbookDetail | "failed";
}) {
  const t = useTranslations();
  const lang = useLocale();

  const reveal = useRevealOpen();
  const { target, base } = pack.meta;
  const languageOf: LanguageOf = (kind) =>
    kind === "toBase" || kind === "matchToBase" ? base : target;
  const ready = detail === "failed" ? null : detail;

  const stats: { label: string; value: string }[] = [
    {
      label: t("wordbook.missedInARow"),
      value: String(longestRun(entry.kinds, game)),
    },
    {
      label: t("wordbook.rightInARow"),
      value: ready ? String(ready.rightInARow) : t("wordbook.none"),
    },
    { label: t("wordbook.tooSlow"), value: String(entry.timeouts) },
    {
      label: t("wordbook.averageAnswer"),
      value: ready ? secondsText(ready.averageMs, t) : t("wordbook.none"),
    },
    {
      label: t("wordbook.firstSeen"),
      value: dateText(entry.firstSeenAt, lang, t),
    },
  ];

  return (
    <div ref={reveal} className={w.drawer}>
      <div id={id} className={w.details}>
        <p className={w.why}>
          <span className={w.whyLabel}>
            {t("wordbook.whyLabel", {
              label: t(`wordbook.labels.${entry.label.label}`),
            })}
          </span>{" "}
          {whyText(entry.label, at, t)}
        </p>
        <ByPrompt entry={entry} languageOf={languageOf} />

        <dl className={w.stats}>
          {stats.map((st) => (
            <div key={st.label} className={w.stat}>
              <dt className={w.statLabel}>{st.label}</dt>
              <dd className={w.statValue}>{st.value}</dd>
            </div>
          ))}
        </dl>

        {ready && ready.wrongAnswers.length > 0 && (
          <WrongAnswers detail={ready} languageOf={languageOf} />
        )}
      </div>
    </div>
  );
}

/** Right answers out of all for each prompt kind the item was asked in, with a meter. */
function ByPrompt({
  entry,
  languageOf,
}: {
  entry: WordbookEntry;
  languageOf: LanguageOf;
}) {
  const t = useTranslations();

  return (
    <section className={w.section}>
      <h3 className={w.sectionLabel}>{t("wordbook.byPrompt")}</h3>
      <ul className={w.kinds}>
        {entry.kinds.map((k) => {
          const total = k.right + k.wrong + k.timeouts;
          const filled = Math.round(
            (METER_SQUARES * k.right) / Math.max(total, 1),
          );

          return (
            <li key={k.kind} className={w.kind}>
              <span className={w.kindName}>
                {t(`wordbook.promptKinds.${k.kind}`, {
                  language: languageOf(k.kind).name,
                })}
              </span>
              <span
                className={w.meter}
                role="img"
                aria-label={t("wordbook.meterAria", {
                  n: percent(k.right, total),
                })}
              >
                {Array.from({ length: METER_SQUARES }, (_, i) => (
                  <span
                    key={i}
                    className={i < filled ? w.meterOn : w.meterOff}
                  />
                ))}
              </span>
              <span className={w.kindCount}>
                {t("wordbook.rightOf", { right: k.right, total })}
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** The wrong answers given, most often first. */
function WrongAnswers({
  detail,
  languageOf,
}: {
  detail: WordbookDetail;
  languageOf: LanguageOf;
}) {
  const t = useTranslations();

  return (
    <section className={w.section}>
      <h3 className={w.sectionLabel}>{t("wordbook.wrongAnswers")}</h3>
      <ul className={w.givens}>
        {detail.wrongAnswers.map((g) => (
          <li key={`${g.kind}:${g.given}`} className={w.given}>
            <LangSpan
              t={langText(languageOf(g.kind), g.given)}
              className={w.givenText}
            />
            {g.count > 1 && (
              <span
                className={w.givenCount}
                aria-label={t("wordbook.timesAria", { n: g.count })}
              >
                {t("wordbook.times", { n: g.count })}
              </span>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
