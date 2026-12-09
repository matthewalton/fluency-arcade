"use client";

import {
  type DueForecast,
  dueForecast,
} from "@fluency-arcade/core/features/wordbook/dueForecast";
import { itemFacts } from "@fluency-arcade/core/features/wordbook/itemFacts";
import { LABELS } from "@fluency-arcade/core/features/wordbook/itemLabel";
import { shownGroups } from "@fluency-arcade/core/features/wordbook/shownGroups";
import type {
  GroupedEntry,
  WordbookBoards,
  WordbookGroups,
} from "@fluency-arcade/core/features/wordbook/wordbook";
import { isFiltering } from "@fluency-arcade/core/features/wordbook/wordbookFilter";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";

import { Boards } from "./Boards";
import { Groups } from "./Groups";
import { ListHead } from "./ListHead";
import { Empty, LoadFailed, Message } from "./Messages";
import { useBook } from "./useBook";
import { useWordbookNav, type WordbookNav } from "./useWordbookNav";
import { WordbookLink } from "./WordbookLink";

import w from "./wordbook.module.css";

/**
 * The due counts the boards show: every item's from the server, or the
 * matches' while the search or a filter is on; null while every item is
 * still on its way to filter.
 */
function forecastOf(
  book: WordbookGroups,
  matches: GroupedEntry[] | "loading" | null,
): DueForecast | null {
  if (matches === "loading") {
    return null;
  }

  return matches
    ? dueForecast(matches, book.at)
    : { due: book.counts.due, tomorrow: book.tomorrow };
}

/**
 * No words yet: the boards (FOCUS TODAY's PLAY among them) over the empty
 * list, which has its own PLAY only when the boards didn't load.
 */
function NoWords({
  book,
  boards,
}: {
  book: WordbookGroups;
  boards: WordbookBoards | null;
}) {
  return (
    <>
      {boards && (
        <Boards
          counts={book.counts}
          forecast={forecastOf(book, null)}
          matches={null}
          boards={boards}
        />
      )}
      <div className={w.panel}>
        <Empty play={!boards} />
      </div>
    </>
  );
}

/** No row matches the search and filters; CLEAR FILTERS goes back to the plain list. */
function NoMatches({ nav }: { nav: WordbookNav }) {
  const t = useTranslations();

  return (
    <Message
      title={t("wordbook.noMatchesTitle")}
      text={t("wordbook.noMatchesBody")}
    >
      <WordbookLink
        href={nav.clearHref}
        className={w.plain}
        onClick={nav.forget}
      >
        {t("wordbook.clearFilters")}
      </WordbookLink>
    </Message>
  );
}

/**
 * One account's Wordbook in one pack, as the URL names it (`wordbookHref`),
 * streamed in from the server: FOCUS TODAY and PROGRESS over one panel, the
 * search, FILTER and the Anki export over the items grouped by label. Every
 * change is the URL (`useWordbookNav`); the rows are the server's, or the
 * browser's matches of every item through the search and filters
 * (`shownGroups`).
 */
export function Book({
  book,
  boards,
}: {
  /** Null for a failed read. */
  book: WordbookGroups | null;
  /** FOCUS TODAY and PROGRESS; null for a failed read, which leaves them out. */
  boards: WordbookBoards | null;
}) {
  const { pack } = useBook();
  const router = useRouter();
  const nav = useWordbookNav({ book });

  if (!book) {
    return (
      <div className={w.panel}>
        <LoadFailed onRetry={() => router.refresh()} />
      </div>
    );
  }

  if (LABELS.every((label) => book.counts[label] === 0)) {
    return <NoWords book={book} boards={boards} />;
  }

  const { filters, shown } = nav.asked;
  const { groups, matches: found } = shownGroups(book, {
    filters,
    shown,
    facts: itemFacts(pack),
  });
  // Every match, for the export: null when not filtering,
  // "loading" until every item has arrived to filter.
  const matches = isFiltering(filters) && !nav.listed ? "loading" : found;

  return (
    <>
      {boards && (
        <Boards
          counts={book.counts}
          forecast={forecastOf(book, matches)}
          matches={matches === "loading" ? null : matches}
          boards={boards}
        />
      )}
      <div className={w.panel}>
        <ListHead nav={nav} matches={matches} />
        {found?.length === 0 ? (
          <NoMatches nav={nav} />
        ) : (
          <Groups book={book} groups={groups} nav={nav} />
        )}
      </div>
    </>
  );
}
