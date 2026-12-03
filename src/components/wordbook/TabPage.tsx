import { type RefObject, useId } from "react";

import { WORDBOOK } from "@/config/game";
import { fill, strings } from "@/i18n/strings";
import { useArrowFocus } from "@/lib/useArrowFocus";
import type { WordbookTab } from "@/lib/wordbookFilter";
import type { wordbookRows } from "@/lib/wordbookRows";
import type { WordbookPlace } from "@/lib/wordbookUrl";
import type { WordbookDetail } from "@/server/data/wordbookDetail";
import type { WordbookEntry } from "@/server/data/wordbookTotals";
import type { Wordbook } from "@/server/wordbook";

import { Filters } from "./Filters";
import { Message } from "./Messages";
import { Pager } from "./Pager";
import { Row } from "./Row";
import { TabTools } from "./TabTools";
import { useBook } from "./useBook";
import type { WordbookNav } from "./useWordbookNav";
import { WordbookLink } from "./WordbookLink";

import w from "../wordbook.module.css";

const s = strings.wordbook;

/** The line in place of a tab with no items in it yet; null when it has some. */
function emptyTab(book: Wordbook, tab: WordbookTab) {
  if (tab === "missed") {
    return book.missedCount === 0 ? (
      <Message title={s.noMissesTitle} text={s.noMissesBody} />
    ) : null;
  }

  return book.bestCount === 0 ? (
    <Message
      title={s.noBestTitle}
      text={fill(s.noBestBody, { n: WORDBOOK.bestMinAnswers })}
    />
  ) : null;
}

/** No row matches the search and filters; CLEAR FILTERS goes back to the plain list. */
function NoMatches({ nav }: { nav: WordbookNav }) {
  return (
    <Message title={s.noMatchesTitle} text={s.noMatchesBody}>
      <WordbookLink
        href={nav.clearHref}
        className={w.plain}
        onClick={nav.forget}
      >
        {s.clearFilters}
      </WordbookLink>
    </Message>
  );
}

/**
 * A tab's panel: the search, ORDER and filters (`Filters`; a side column on a
 * desktop, one row on a phone) beside the practice and export line
 * (`TabTools`), a page of rows and the pager; or the line saying the tab is
 * empty.
 */
export function TabPage({
  book,
  loaded,
  rows,
  matches,
  nav,
  detail,
  listRef,
}: {
  book: Wordbook;
  /** The URL the server loaded the book for. */
  loaded: WordbookPlace;
  rows: ReturnType<typeof wordbookRows<WordbookEntry>>;
  matches: WordbookEntry[] | "loading" | null;
  nav: WordbookNav;
  detail: Promise<WordbookDetail | null> | null;
  listRef: RefObject<HTMLOListElement | null>;
}) {
  const { pack } = useBook();
  const id = useId();
  const { asked } = nav;
  const empty = emptyTab(book, loaded.query.tab);

  // ↑ ↓ move between the rows' links (an open row's details are skipped).
  useArrowFocus(listRef, `.${w.head}`);

  if (empty) {
    return empty;
  }

  return (
    <div className={w.page}>
      <Filters
        nav={nav}
        tab={asked.query.tab}
        showOrder={asked.query.tab === "missed" && book.missedCount > 1}
      />
      <div className={w.main}>
        <TabTools tab={loaded.query.tab} matches={matches} nav={nav} />
        {rows.matches?.length === 0 ? (
          <NoMatches nav={nav} />
        ) : (
          <ol
            ref={listRef}
            className={`${w.list} ${nav.loading ? w.busy : ""}`}
            aria-busy={nav.loading}
          >
            {rows.entries.map((e) => (
              <Row
                key={e.itemId}
                id={`${id}-${e.itemId}`}
                pack={pack}
                entry={e}
                tab={loaded.query.tab}
                order={loaded.query.order}
                game={asked.filters.game}
                open={asked.open === e.itemId}
                detail={loaded.open === e.itemId ? detail : null}
                href={nav.rowHref(e.itemId)}
              />
            ))}
          </ol>
        )}
        {rows.pageCount > 1 && (
          <Pager
            page={rows.page}
            pageCount={rows.pageCount}
            busy={nav.loading}
            hrefOf={nav.pageHref}
            onTurn={nav.onPage}
          />
        )}
      </div>
    </div>
  );
}
