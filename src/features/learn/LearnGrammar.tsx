import { getTranslations } from "next-intl/server";

import type { LearnContent } from "@/features/learn/learnPage";

import { LangSpan } from "../../components/LangSpan";

import l from "./learn.module.css";

/**
 * The learn page's sample grammar points under the pack's total count;
 * nothing when the pack has none.
 */
export async function LearnGrammar({
  grammar,
  count,
}: {
  grammar: LearnContent["grammar"];
  count: number;
}) {
  const t = await getTranslations();

  if (grammar.length === 0) {
    return null;
  }

  return (
    <section className={l.section} aria-labelledby="learn-grammar">
      <h2 id="learn-grammar" className={l.heading}>
        {t("learn.grammarHeading", { n: count })}
      </h2>
      <ul className={l.grammar}>
        {grammar.map((g) => (
          <li key={g.id} className={l.grammarPoint}>
            <LangSpan t={g.form} className={l.grammarForm} />
            <LangSpan t={g.meaning} className={l.grammarMeaning} />
          </li>
        ))}
      </ul>
    </section>
  );
}
