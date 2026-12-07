import { WORDBOOK } from "@fluency-arcade/core/config/game";
import { itemFacts } from "@fluency-arcade/core/features/wordbook/itemFacts";
import type {
  Wordbook,
  WordbookEntry,
} from "@fluency-arcade/core/features/wordbook/wordbook";
import {
  filterEntries,
  isFiltering,
  NO_FILTERS,
  packTiers,
  type WordbookTab,
} from "@fluency-arcade/core/features/wordbook/wordbookFilter";
import { joinPages } from "@fluency-arcade/core/features/wordbook/wordbookJson";
import { loadPack } from "@fluency-arcade/core/packs/index";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";
import {
  keepPreviousData,
  useInfiniteQuery,
  useQuery,
} from "@tanstack/react-query";
import { use } from "react";
import { useTranslations } from "use-intl";

import { BookFrame, type TabCounts } from "./BookFrame";
import { Empty, LoadFailed, Message } from "./Messages";
import type { WordbookPlace } from "./Wordbook";
import { wordbookListQuery, wordbookPagesQuery } from "./wordbookQueries";
import { WordbookRows } from "./WordbookRows";
import { WordbookSkeleton } from "./WordbookSkeleton";

type Translate = ReturnType<typeof useTranslations<never>>;

/** Each tab's count: its items, or the matches out of them on the filtered tab. */
function tabCounts(
  book: Wordbook,
  shown: WordbookTab,
  matches: number | null,
  t: Translate,
): TabCounts {
  const count = (tab: WordbookTab, total: number) =>
    matches != null && tab === shown
      ? t("wordbook.filteredCount", { n: matches, total })
      : String(total);

  return {
    missed: count("missed", book.missedCount),
    best: count("best", book.bestCount),
  };
}

/** The line in place of a tab with no items in it yet; null when it has some. */
function emptyTab(book: Wordbook, tab: WordbookTab, t: Translate) {
  if (tab === "missed") {
    return book.missedCount === 0 ? (
      <Message
        title={t("wordbook.noMissesTitle")}
        text={t("wordbook.noMissesBody")}
      />
    ) : null;
  }

  return book.bestCount === 0 ? (
    <Message
      title={t("wordbook.noBestTitle")}
      text={t("wordbook.noBestBody", { n: WORDBOOK.bestMinAnswers })}
    />
  ) : null;
}

/**
 * A loaded tab: no words yet, the tab's empty line, NO MATCHES with CLEAR
 * FILTERS, or its rows (`matches` while filtering, once they are here, else
 * the pages read so far).
 */
function TabBody({
  pack,
  place,
  onPlace,
  book,
  matches,
  pages,
  loadingMore,
  onEnd,
}: {
  pack: LanguagePack;
  place: WordbookPlace;
  onPlace: (place: WordbookPlace) => void;
  book: Wordbook;
  matches: WordbookEntry[] | null;
  pages: WordbookEntry[];
  loadingMore: boolean;
  onEnd: () => void;
}) {
  const t = useTranslations();
  const { tab, order, filters } = place;

  if (book.seen === 0) {
    return <Empty />;
  }

  if (matches?.length === 0) {
    return (
      <Message
        title={t("wordbook.noMatchesTitle")}
        text={t("wordbook.noMatchesBody")}
        action={{
          label: t("wordbook.clearFilters"),
          onPress: () => onPlace({ ...place, filters: NO_FILTERS }),
        }}
      />
    );
  }

  return (
    emptyTab(book, tab, t) ?? (
      <WordbookRows
        key={`${tab}:${order}`}
        pack={pack}
        tab={tab}
        order={order}
        game={filters.game}
        entries={matches ?? pages}
        busy={isFiltering(filters) && !matches}
        loadingMore={loadingMore}
        onEnd={onEnd}
      />
    )
  );
}

/**
 * The account's Wordbook in one pack: the tab's pages, read as the player
 * scrolls, or while the search or a filter is on, the tab's whole list
 * narrowed on the device by the same rules as the web (`filterEntries`).
 * Until the tab's first page is here the list is its skeleton; the tabs
 * keep the counts they had.
 */
export function Book({
  packId,
  place,
  onPlace,
}: {
  packId: string;
  place: WordbookPlace;
  onPlace: (place: WordbookPlace) => void;
}) {
  const t = useTranslations();
  const pack = use(loadPack(packId));
  const { tab, order, filters } = place;
  const pages = useInfiniteQuery({
    ...wordbookPagesQuery(packId, tab, order),
    placeholderData: keepPreviousData,
  });
  const filtering = isFiltering(filters);
  const list = useQuery({
    ...wordbookListQuery(packId, tab, order),
    enabled: filtering,
  });
  const book = pages.data?.pages.at(-1) ?? null;
  const matches: WordbookEntry[] | null =
    filtering && list.data
      ? filterEntries(list.data, filters, itemFacts(pack))
      : null;

  return (
    <BookFrame
      place={place}
      onPlace={onPlace}
      counts={book && tabCounts(book, tab, matches?.length ?? null, t)}
      tiers={packTiers(pack)}
      showOrder={tab === "missed" && (book?.missedCount ?? 0) > 1}
    >
      {!book ? (
        pages.isError ? (
          <LoadFailed onRetry={() => void pages.refetch()} />
        ) : (
          <WordbookSkeleton />
        )
      ) : filtering && !matches && list.isError ? (
        // The whole list for the search or a filter didn't come.
        <LoadFailed onRetry={() => void list.refetch()} />
      ) : pages.isPlaceholderData ? (
        <WordbookSkeleton />
      ) : (
        <TabBody
          pack={pack}
          place={place}
          onPlace={onPlace}
          book={book}
          matches={matches}
          pages={joinPages(pages.data?.pages ?? [])}
          loadingMore={!matches && pages.isFetchingNextPage}
          onEnd={() => {
            if (!filtering && pages.hasNextPage && !pages.isFetchingNextPage) {
              void pages.fetchNextPage();
            }
          }}
        />
      )}
    </BookFrame>
  );
}
