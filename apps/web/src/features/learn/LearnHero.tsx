import type { PackShell } from "@fluency-arcade/core/packs/types";
import { getTranslations } from "next-intl/server";

import type { LearnContent } from "@/features/learn/learnPage";
import { DEFAULT_INTERFACE_LANG } from "@/i18n/interfaceLang";
import { languageList } from "@/lib/seo";

import { LearnPlay } from "./LearnPlay";

import l from "./learn.module.css";

/** The page's opening: the language's own name, what the pack holds, and PLAY. */
export async function LearnHero({
  packId,
  pack,
  counts,
}: {
  packId: string;
  pack: PackShell;
  counts: LearnContent["counts"];
}) {
  const t = await getTranslations();

  const { target, base } = pack.meta;
  const parts = [
    t("learn.words", { n: counts.words, language: target.name }),
    ...(counts.sentences > 0
      ? [t("learn.sentences", { n: counts.sentences })]
      : []),
    ...(counts.grammar > 0 ? [t("learn.grammar", { n: counts.grammar })] : []),
  ];

  return (
    <section className={l.hero}>
      <span className={l.eyebrow}>
        {t("learn.eyebrow", {
          language: target.name.toUpperCase(),
          base: base.name.toUpperCase(),
        })}
      </span>
      <h1 className={l.name} lang={target.code} dir={target.dir}>
        {target.nativeName}
      </h1>
      <p className={l.lead}>
        {t("learn.lead", {
          counts: languageList(parts, DEFAULT_INTERFACE_LANG),
        })}
      </p>
      <LearnPlay packId={packId} size="hero" />
    </section>
  );
}
