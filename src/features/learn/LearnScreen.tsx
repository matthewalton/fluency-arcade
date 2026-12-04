import type { LearnContent } from "@/features/learn/learnPage";
import { getShellTranslations } from "@/i18n/shellTranslations";
import type { PackShell } from "@/packs/types";

import { Brand } from "../../components/Brand";
import { PackFonts } from "../../components/PackFonts";
import { packVars } from "../../components/packVars";
import { LearnFooter } from "./LearnFooter";
import { LearnGames } from "./LearnGames";
import { LearnGrammar } from "./LearnGrammar";
import { LearnHero } from "./LearnHero";
import { LearnPlay } from "./LearnPlay";
import { LearnWords } from "./LearnWords";

import l from "./learn.module.css";

/**
 * A language pack's public page (`/learn/korean`; board round 28, option A
 * Hero): the language's own name, what the pack holds, one card per
 * minigame with a real item, words by difficulty, grammar points, and PLAY.
 * Rendered on the server; everything on it comes from the pack.
 */
export async function LearnScreen({
  packId,
  pack,
  content,
}: {
  packId: string;
  pack: PackShell;
  content: LearnContent;
}) {
  const t = await getShellTranslations();

  return (
    <div className={l.page} style={packVars(pack)}>
      <PackFonts pack={pack} />
      <header className={l.bar}>
        <Brand place="publicPage" shell />
        <span className={l.free}>{t("learn.free")}</span>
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
