import { mixedUpWith } from "@fluency-arcade/core/features/wordbook/mixedUp";
import type { WrongAnswer } from "@fluency-arcade/core/features/wordbook/wordbook";
import { langText, type PromptKind } from "@fluency-arcade/core/game/types";
import type {
  LanguageInfo,
  LanguagePack,
} from "@fluency-arcade/core/packs/types";
import { useTranslations } from "next-intl";

import { LangSpan } from "../../components/LangSpan";

import w from "./wordbook.module.css";

/**
 * The wrong answers given, most often first, each naming the other pack item
 * it belongs to if it is one's answer; headed MIXED UP WITH when one does,
 * otherwise as plain wrong answers.
 */
export function MixedUp({
  pack,
  itemId,
  wrongAnswers,
  languageOf,
}: {
  pack: LanguagePack;
  itemId: string;
  wrongAnswers: WrongAnswer[];
  /** The language a prompt kind's answer is given in. */
  languageOf: (kind: PromptKind) => LanguageInfo;
}) {
  const t = useTranslations();
  const answers = wrongAnswers.map((a) => ({
    ...a,
    belongsTo: mixedUpWith(pack, itemId, a),
  }));
  const named = answers.some((a) => a.belongsTo);

  return (
    <section className={w.section}>
      <h3 className={w.sectionLabel}>
        {t(named ? "wordbook.mixedUpWith" : "wordbook.wrongAnswers")}
      </h3>
      <ul className={w.givens}>
        {answers.map((a) => (
          <li key={`${a.kind}:${a.given}`} className={w.given}>
            <LangSpan
              t={langText(languageOf(a.kind), a.given)}
              className={w.givenText}
            />
            {a.count > 1 && (
              <span
                className={w.givenCount}
                aria-label={t("wordbook.timesAria", { n: a.count })}
              >
                {t("wordbook.times", { n: a.count })}
              </span>
            )}
            {a.belongsTo && (
              <span className={w.givenItem}>
                {t("wordbook.thatsItem")}{" "}
                <LangSpan t={a.belongsTo} className={w.givenItemText} />
              </span>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
