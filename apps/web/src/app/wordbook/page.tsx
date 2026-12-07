import { isFiltering } from "@fluency-arcade/core/features/wordbook/wordbookFilter";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";

import { InScreen } from "@/components/InScreen";
import { AreaFallback } from "@/components/ScreenFallbacks";
import { loadWeekSummary } from "@/features/coach/server/data/weekSummary";
import { shownPackId } from "@/features/language/packCookie";
import { readChosenPack } from "@/features/language/server/chosenPack";
import { loadChosenMissedLists } from "@/features/study/server/data/missed";
import { Book } from "@/features/wordbook/Book";
import { BookSkeleton } from "@/features/wordbook/BookSkeleton";
import { loadWordbookPage } from "@/features/wordbook/server/wordbookPage";
import { WordbookScreen } from "@/features/wordbook/WordbookScreen";
import { readWordbookUrl } from "@/features/wordbook/wordbookUrl";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations();

  return {
    title: t("wordbook.pageTitle"),
    // Account-only: kept out of search, but crawlable so the noindex is read.
    robots: { index: false },
  };
}

/**
 * The Wordbook: the shell is static, its top bar over the book's skeleton;
 * the top bar and frame stream in once the chosen pack and the account are
 * read (ADR 0018), and the page the URL names streams in behind them, so the
 * router caches and prefetches pages by URL. `WordbookScreen`'s skeleton
 * holds its place until then.
 */
export default function WordbookPage({ searchParams }: PageProps<"/wordbook">) {
  return (
    <Suspense
      fallback={
        <AreaFallback screen="wordbook">
          <BookSkeleton shell />
        </AreaFallback>
      }
    >
      <InScreen>
        <WordbookScreen>
          <Page searchParams={searchParams} />
        </WordbookScreen>
      </InScreen>
    </Suspense>
  );
}

async function Page({
  searchParams,
}: Pick<PageProps<"/wordbook">, "searchParams">) {
  const loaded = readWordbookUrl(await searchParams);
  const { query } = loaded;
  // Before a language is chosen the Wordbook, like the top bar, shows the default pack.
  const packId = shownPackId(await readChosenPack());
  // While the search or a filter is on, the browser filters the tab's whole
  // list (by its own clock, for When) and pages the matches itself.
  const whole = isFiltering(loaded.filters);
  // Null for a failed read (a guest never sees the Book), as are the summary
  // and the missed lists, read with the page so PRACTISE MISSED WORDS is
  // settled in the first render.
  const [book, summary, missed] = await Promise.all([
    readBook(packId, whole ? { ...query, page: 1 } : query, whole),
    readSummary(packId),
    readMissed(),
  ]);

  return <Book loaded={loaded} book={book} summary={summary} missed={missed} />;
}

async function readBook(...args: Parameters<typeof loadWordbookPage>) {
  try {
    return await loadWordbookPage(...args);
  } catch (error) {
    // The Book shows the load-failed line and RETRY; the cause goes to the server log.
    console.error(error);

    return null;
  }
}

async function readMissed() {
  try {
    return await loadChosenMissedLists();
  } catch (error) {
    // The Wordbook shows without PRACTISE MISSED WORDS; the cause goes to the server log.
    console.error(error);

    return null;
  }
}

async function readSummary(packId: string) {
  try {
    return await loadWeekSummary(packId);
  } catch (error) {
    // The Wordbook shows without Stik's summary; the cause goes to the server log.
    console.error(error);

    return null;
  }
}
