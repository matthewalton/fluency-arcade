import { useState } from "react";

import { WORDBOOK } from "@/config/game";
import { fill, strings } from "@/i18n/strings";
import type { WordbookTab } from "@/lib/wordbookFilter";
import type { WordbookEntry } from "@/server/wordbook";

import { PracticeMissed } from "../PracticeMissed";
import { AnkiExportButton } from "./AnkiExportButton";
import { useBook } from "./useBook";
import type { WordbookNav } from "./useWordbookNav";

import w from "../wordbook.module.css";

const s = strings.wordbook;

/**
 * The thin line above a tab's list: PRACTISE ▸ (MISSED) or the BEST line on
 * the left, the Anki export icon on the right. It keeps its height while
 * practice loads, so the list never moves. While the list is filtered, the
 * practice and export take every match, not just the page.
 */
export function TabTools({
  tab,
  matches,
  nav,
}: {
  /** The tab the server loaded. */
  tab: WordbookTab;
  /** Every match while filtering; null when not, "loading" until they arrive. */
  matches: WordbookEntry[] | "loading" | null;
  nav: WordbookNav;
}) {
  const { pack, userId } = useBook();
  const [exportFailed, setExportFailed] = useState(false);

  return (
    <>
      <div className={w.listHead}>
        {tab === "missed" ? (
          <PracticeMissed
            pack={pack}
            userId={userId}
            only={
              Array.isArray(matches) ? matches.map((e) => e.itemId) : matches
            }
          />
        ) : (
          <p className={w.intro}>
            {fill(s.bestIntro, { n: WORDBOOK.bestMinAnswers })}
          </p>
        )}
        <AnkiExportButton
          pack={pack}
          tab={tab}
          order={nav.asked.query.order}
          filtered={matches}
          onFail={setExportFailed}
        />
      </div>
      {exportFailed && (
        <p className={`${w.intro} ${w.exportError}`} role="alert">
          {s.ankiExportError}
        </p>
      )}
    </>
  );
}
