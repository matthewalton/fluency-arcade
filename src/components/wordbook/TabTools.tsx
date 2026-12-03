import { useState } from "react";

import { WORDBOOK } from "@/config/game";
import { fill, strings } from "@/i18n/strings";
import type { Wordbook, WordbookQuery } from "@/server/wordbook";

import { PracticeMissed } from "../PracticeMissed";
import { AnkiExportButton } from "./AnkiExportButton";
import { OrderSelect } from "./OrderSelect";
import { useBook } from "./useBook";
import type { WordbookNav } from "./useWordbookNav";

import w from "../wordbook.module.css";

const s = strings.wordbook;

/**
 * The top of a tab's panel: practice (MISSED) or the BEST line, the ORDER
 * and the Anki export. While the list is filtered, the practice and export
 * take every match, not just the page.
 */
export function TabTools({
  book,
  query,
  nav,
}: {
  book: Wordbook;
  query: WordbookQuery;
  nav: WordbookNav;
}) {
  const { pack, userId } = useBook();
  const [exportFailed, setExportFailed] = useState(false);
  const missed = query.tab === "missed";
  // Null when not filtering; "loading" until the matches for what was asked arrive.
  const matches = nav.settled ? book.matches : "loading";

  return (
    <>
      {missed ? (
        <PracticeMissed
          pack={pack}
          userId={userId}
          only={Array.isArray(matches) ? matches.map((e) => e.itemId) : matches}
        />
      ) : (
        <p className={w.intro}>
          {fill(s.bestIntro, { n: WORDBOOK.bestMinAnswers })}
        </p>
      )}
      <div className={w.tools}>
        {missed && book.missedCount > 1 && (
          <OrderSelect
            value={nav.asked.order}
            onPrefetch={nav.prefetchOrders}
            onChange={nav.reorder}
          />
        )}
        <AnkiExportButton
          pack={pack}
          tab={query.tab}
          order={nav.asked.order}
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
