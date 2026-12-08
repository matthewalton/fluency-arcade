"use client";

import { itemFacts } from "@fluency-arcade/core/features/wordbook/itemFacts";
import { LABELS } from "@fluency-arcade/core/features/wordbook/itemLabel";
import type { WordbookGroups } from "@fluency-arcade/core/features/wordbook/wordbook";
import { isFiltering } from "@fluency-arcade/core/features/wordbook/wordbookFilter";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";

import type { WeekTip } from "@/features/coach/weekSummary";
import type { MissedLists } from "@/features/study/missedLists";
import { shownGroups } from "@/features/wordbook/shownGroups";

import { Groups } from "./Groups";
import { ListHead } from "./ListHead";
import { Empty, LoadFailed, Message } from "./Messages";
import { useBook } from "./useBook";
import { useWordbookNav, type WordbookNav } from "./useWordbookNav";
import { WordbookCoach } from "./WordbookCoach";
import { WordbookLink } from "./WordbookLink";

import w from "./wordbook.module.css";

/**
 * No words yet: Stik's welcome, when the summary loaded, has the one PLAY.
 * It is the welcome even if the summary saw rounds the Wordbook doesn't list.
 */
function NoWords({ summary }: { summary: WeekTip | null }) {
  return (
    <>
      {summary && (
        <WordbookCoach tip={{ kind: "welcome" }} missed={null} only={null} />
      )}
      <div className={w.panel}>
        <Empty play={!summary} />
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
 * streamed in from the server: Stik's weekly summary over one panel, the
 * search, FILTER and the Anki export over the items grouped by label. Every
 * change is the URL (`useWordbookNav`); the rows are the server's, or the
 * browser's matches of every item through the search and filters
 * (`shownGroups`).
 */
export function Book({
  book,
  summary,
  missed,
}: {
  /** Null for a failed read. */
  book: WordbookGroups | null;
  /** Stik's weekly summary; null for a failed read. */
  summary: WeekTip | null;
  /** The account's missed items, for practice; null for a failed read. */
  missed: MissedLists | null;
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
    return <NoWords summary={summary} />;
  }

  const { filters, shown } = nav.asked;
  const { groups, matches: found } = shownGroups(book, {
    filters,
    shown,
    facts: itemFacts(pack),
  });
  // Every match, for practice and the export: null when not filtering,
  // "loading" until every item has arrived to filter.
  const matches = isFiltering(filters) && !nav.listed ? "loading" : found;

  return (
    <>
      {summary && (
        <WordbookCoach
          tip={summary}
          missed={missed}
          only={Array.isArray(matches) ? matches.map((e) => e.itemId) : matches}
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
