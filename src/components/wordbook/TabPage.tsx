import { type RefObject, useId } from "react";

import { WORDBOOK } from "@/config/game";
import { fill, strings } from "@/i18n/strings";
import type { Wordbook, WordbookQuery } from "@/server/wordbook";

import { Button } from "../ui/Button";
import { Filters } from "./Filters";
import { Message } from "./Messages";
import { Pager } from "./Pager";
import { Row } from "./Row";
import { TabTools } from "./TabTools";
import { useBook } from "./useBook";
import type { RowDetail } from "./useRowDetail";
import type { WordbookNav } from "./useWordbookNav";

import w from "../wordbook.module.css";

const s = strings.wordbook;

/**
 * A tab's panel: its tools (`TabTools`), the search and filters, a page of
 * rows and the pager, or the line saying the tab is empty.
 */
export function TabPage({
  book,
  query,
  nav,
  rows,
  listRef,
}: {
  book: Wordbook;
  /** The page the rows were loaded for. */
  query: WordbookQuery;
  nav: WordbookNav;
  rows: RowDetail;
  listRef: RefObject<HTMLOListElement | null>;
}) {
  const { pack } = useBook();
  const id = useId();
  const { asked } = nav;
  const missed = query.tab === "missed";

  if (missed && book.missedCount === 0) {
    return <Message title={s.noMissesTitle} text={s.noMissesBody} />;
  }

  if (!missed && book.bestCount === 0) {
    return (
      <Message
        title={s.noBestTitle}
        text={fill(s.noBestBody, { n: WORDBOOK.bestMinAnswers })}
      />
    );
  }

  return (
    <>
      <TabTools book={book} query={query} nav={nav} />
      <Filters
        tiers={nav.tiers}
        tab={asked.tab}
        filters={asked.filters}
        onChange={nav.refine}
      />
      {book.matches?.length === 0 ? (
        <Message title={s.noMatchesTitle} text={s.noMatchesBody}>
          <Button className={w.plain} onClick={nav.clear}>
            {s.clearFilters}
          </Button>
        </Message>
      ) : (
        <ol
          ref={listRef}
          className={`${w.list} ${nav.loading ? w.busy : ""}`}
          aria-busy={nav.loading}
        >
          {book.entries.map((e) => (
            <Row
              key={e.itemId}
              id={`${id}-${e.itemId}`}
              pack={pack}
              entry={e}
              tab={query.tab}
              order={query.order}
              game={asked.filters.game}
              open={rows.openId === e.itemId}
              detail={rows.detail}
              onToggle={() => rows.toggle(e.itemId)}
            />
          ))}
        </ol>
      )}
      {book.pageCount > 1 && (
        <Pager
          page={book.page}
          pageCount={book.pageCount}
          busy={nav.loading}
          onTurn={nav.turn}
        />
      )}
    </>
  );
}
