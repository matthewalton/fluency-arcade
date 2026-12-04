import { useState } from "react";

import { WORDBOOK } from "@/config/game";
import type { WordbookEntry } from "@/features/wordbook/server/data/wordbookTotals";
import type { WordbookTab } from "@/features/wordbook/wordbookFilter";
import { fill } from "@/i18n/fill";
import { useStrings } from "@/i18n/StringsProvider";

import { AnkiExportButton } from "./AnkiExportButton";
import { useBook } from "./useBook";
import type { WordbookNav } from "./useWordbookNav";

import w from "./wordbook.module.css";

/**
 * The thin line above a tab's list: the BEST line on the left (on BEST), the
 * Anki export icon on the right. While the list is filtered, the export takes
 * every match, not just the page.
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
  const strings = useStrings();
  const s = strings.wordbook;

  const { pack } = useBook();
  const [exportFailed, setExportFailed] = useState(false);

  return (
    <>
      <div className={w.listHead}>
        {tab === "best" && (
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
