import type { LearnContent } from "@/features/learn/learnPage";
import { fill } from "@/i18n/fill";
import { defaultStrings } from "@/i18n/interfaceText";
import { languageList } from "@/lib/seo";
import type { PackShell } from "@/packs/types";

import { LearnPlay } from "./LearnPlay";

import l from "./learn.module.css";

const s = defaultStrings.learn;

/** The page's opening: the language's own name, what the pack holds, and PLAY. */
export function LearnHero({
  packId,
  pack,
  counts,
}: {
  packId: string;
  pack: PackShell;
  counts: LearnContent["counts"];
}) {
  const { target, base } = pack.meta;
  const parts = [
    fill(s.words, { n: counts.words, language: target.name }),
    ...(counts.sentences > 0
      ? [fill(s.sentences, { n: counts.sentences })]
      : []),
    ...(counts.grammar > 0 ? [fill(s.grammar, { n: counts.grammar })] : []),
  ];

  return (
    <section className={l.hero}>
      <span className={l.eyebrow}>
        {fill(s.eyebrow, {
          language: target.name.toUpperCase(),
          base: base.name.toUpperCase(),
        })}
      </span>
      <h1 className={l.name} lang={target.code} dir={target.dir}>
        {target.nativeName}
      </h1>
      <p className={l.lead}>{fill(s.lead, { counts: languageList(parts) })}</p>
      <LearnPlay packId={packId} size="hero" />
    </section>
  );
}
