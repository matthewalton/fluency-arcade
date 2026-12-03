import { fill, strings } from "@/i18n/strings";
import type { LearnContent } from "@/lib/learnPage";
import { languageList } from "@/lib/seo";
import type { PackShell } from "@/packs/types";

import { Brand } from "./Brand";
import { LearnFooter } from "./LearnFooter";
import { LearnGames } from "./LearnGames";
import { LearnGrammar } from "./LearnGrammar";
import { LearnPlay } from "./LearnPlay";
import { LearnWords } from "./LearnWords";
import { PackFonts } from "./PackFonts";
import { packVars } from "./packVars";

import l from "./learn.module.css";

const s = strings.learn;

/**
 * A language pack's public page (`/learn/korean`; board round 28, option A
 * Hero): the language's own name, what the pack holds, one card per
 * minigame with a real item, words by difficulty, grammar points, and PLAY.
 * Rendered on the server; everything on it comes from the pack.
 */
export function LearnScreen({
  packId,
  pack,
  content,
}: {
  packId: string;
  pack: PackShell;
  content: LearnContent;
}) {
  return (
    <div className={l.page} style={packVars(pack)}>
      <PackFonts pack={pack} />
      <header className={l.bar}>
        <Brand place="publicPage" />
        <span className={l.free}>{s.free}</span>
      </header>

      <main className={l.main}>
        <LearnHero packId={packId} pack={pack} counts={content.counts} />
        <LearnGames games={content.games} />
        <LearnWords difficulties={content.difficulties} />
        <LearnGrammar
          grammar={content.grammar}
          count={content.counts.grammar}
        />
        <div className={l.closing}>
          <LearnPlay packId={packId} size="closing" />
        </div>
      </main>

      <LearnFooter packId={packId} pack={pack} />
    </div>
  );
}

/** The page's opening: the language's own name, what the pack holds, and PLAY. */
function LearnHero({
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
