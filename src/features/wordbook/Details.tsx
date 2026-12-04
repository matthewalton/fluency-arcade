import type { WordbookDetail } from "@/features/wordbook/server/data/wordbookDetail";
import type { WordbookEntry } from "@/features/wordbook/server/data/wordbookTotals";
import {
  type GameFilter,
  longestRun,
} from "@/features/wordbook/wordbookFilter";
import { langText, type PromptKind } from "@/game/types";
import { fill } from "@/i18n/fill";
import { useInterfaceLang, useStrings } from "@/i18n/StringsProvider";
import { dateText } from "@/lib/dates";
import type { LanguageInfo, LanguagePack } from "@/packs/types";

import { LangSpan } from "../../components/LangSpan";
import { percent, secondsText } from "./rowText";
import { useRevealOpen } from "./useRevealOpen";

import w from "./wordbook.module.css";

const METER_SQUARES = 5;

/** The language a prompt kind's answer is given in. */
type LanguageOf = (kind: PromptKind) => LanguageInfo;

/**
 * An opened row's stats: right answers by prompt kind, the item's stats, and
 * the wrong answers given. It opens once the round log's part (`detail`) has
 * arrived or failed, so it opens at its final height and never grows.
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
  detail: WordbookDetail | "failed";
}) {
  const strings = useStrings();
  const s = strings.wordbook;
  const lang = useInterfaceLang();

  const reveal = useRevealOpen();
  const { target, base } = pack.meta;
  const languageOf: LanguageOf = (kind) =>
    kind === "toBase" || kind === "matchToBase" ? base : target;
  const ready = detail === "failed" ? null : detail;

  const stats: { label: string; value: string }[] = [
    { label: s.missedInARow, value: String(longestRun(entry.kinds, game)) },
    {
      label: s.rightInARow,
      value: ready ? String(ready.rightInARow) : s.none,
    },
    { label: s.tooSlow, value: String(entry.timeouts) },
    {
      label: s.averageAnswer,
      value: ready ? secondsText(ready.averageMs, s) : s.none,
    },
    { label: s.firstSeen, value: dateText(entry.firstSeenAt, lang) },
  ];

  return (
    <div ref={reveal} className={w.drawer}>
      <div id={id} className={w.details}>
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
  const strings = useStrings();
  const s = strings.wordbook;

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
  const strings = useStrings();
  const s = strings.wordbook;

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
