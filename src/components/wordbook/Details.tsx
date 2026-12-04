import type { ReactNode } from "react";

import { WORDBOOK } from "@/config/game";
import { langText, type PromptKind } from "@/game/types";
import { fill, strings } from "@/i18n/strings";
import { dateText } from "@/lib/dates";
import { type GameFilter, longestRun } from "@/lib/wordbookFilter";
import type { LanguageInfo, LanguagePack } from "@/packs/types";
import type { WordbookDetail } from "@/server/data/wordbookDetail";
import type { WordbookEntry } from "@/server/data/wordbookTotals";

import { LangSpan } from "../LangSpan";
import { percent, secondsText } from "./rowText";

import styles from "../game.module.css";
import w from "../wordbook.module.css";

const s = strings.wordbook;
const METER_SQUARES = 5;

/** The language a prompt kind's answer is given in. */
type LanguageOf = (kind: PromptKind) => LanguageInfo;

/**
 * An opened row's stats: right answers by prompt kind, the item's stats, and
 * the wrong answers given. Stats from the round log (`detail`) load when the
 * row opens; until then they hold their place.
 */
export function Details({
  id,
  pack,
  entry,
  game,
  detail,
}: {
  id: string;
  pack: LanguagePack;
  entry: WordbookEntry;
  game: GameFilter;
  detail: WordbookDetail | "failed" | undefined;
}) {
  const { target, base } = pack.meta;
  const languageOf: LanguageOf = (kind) =>
    kind === "toBase" || kind === "matchToBase" ? base : target;
  const ready = detail && detail !== "failed" ? detail : null;
  const loading = detail === undefined;
  // Placeholder for a value the round log hasn't returned yet: the same height
  // as the real value, so nothing shifts when it lands.
  const pending: ReactNode = loading ? (
    <>
      <span className={w.skeleton} aria-hidden="true" />
      <span className={styles.srOnly}>{s.loading}</span>
    </>
  ) : (
    s.none
  );

  // Item stats already say whether wrong answers exist, so their section holds
  // its place while loading: one line of chips, as tall as the real line.
  const wrongs = entry.kinds.reduce((n, k) => n + k.wrong, 0);
  const placeholderChips = loading
    ? Math.min(wrongs, WORDBOOK.wrongAnswersShown)
    : 0;

  const stats: { label: string; value: ReactNode }[] = [
    { label: s.missedInARow, value: String(longestRun(entry.kinds, game)) },
    {
      label: s.rightInARow,
      value: ready ? String(ready.rightInARow) : pending,
    },
    { label: s.tooSlow, value: String(entry.timeouts) },
    {
      label: s.averageAnswer,
      value: ready ? secondsText(ready.averageMs) : pending,
    },
    { label: s.firstSeen, value: dateText(entry.firstSeenAt) },
  ];

  return (
    <div className={w.drawer}>
      <div id={id} className={w.details} aria-busy={loading}>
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

        {placeholderChips > 0 && (
          <section className={w.section} aria-hidden="true">
            <h3 className={w.sectionLabel}>{s.wrongAnswers}</h3>
            <ul className={`${w.givens} ${w.givensPending}`}>
              {Array.from({ length: placeholderChips }, (_, i) => (
                <li key={i} className={w.given}>
                  {/* A space in the pack's font, so the chip is as tall as a real one. */}
                  <span className={`${w.givenText} ${w.skeletonChip}`}>
                    &nbsp;
                  </span>
                </li>
              ))}
            </ul>
          </section>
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
  return (
    <section className={w.section}>
      <h3 className={w.sectionLabel}>{s.byPrompt}</h3>
      <ul className={w.kinds}>
        {entry.kinds.map((k) => {
          const total = k.right + k.wrong + k.timeouts;
          const filled = Math.round(
            (METER_SQUARES * k.right) / Math.max(total, 1),
          );

          return (
            <li key={k.kind} className={w.kind}>
              <span className={w.kindName}>
                {fill(s.promptKinds[k.kind], {
                  language: languageOf(k.kind).name,
                })}
              </span>
              <span
                className={w.meter}
                role="img"
                aria-label={fill(s.meterAria, { n: percent(k.right, total) })}
              >
                {Array.from({ length: METER_SQUARES }, (_, i) => (
                  <span
                    key={i}
                    className={i < filled ? w.meterOn : w.meterOff}
                  />
                ))}
              </span>
              <span className={w.kindCount}>
                {fill(s.rightOf, { right: k.right, total })}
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
  return (
    <section className={w.section}>
      <h3 className={w.sectionLabel}>{s.wrongAnswers}</h3>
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
                aria-label={fill(s.timesAria, { n: g.count })}
              >
                {fill(s.times, { n: g.count })}
              </span>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
