import type { Metadata } from "next";
import { Suspense } from "react";

import { InScreen } from "@/components/InScreen";
import { AreaFallback } from "@/components/ScreenFallbacks";
import { Book } from "@/components/wordbook/Book";
import { WordbookLoading } from "@/components/wordbook/Messages";
import { WordbookScreen } from "@/components/wordbook/WordbookScreen";
import { strings } from "@/i18n/strings";
import { shownPackId } from "@/lib/packCookie";
import { isFiltering } from "@/lib/wordbookFilter";
import { readWordbookUrl } from "@/lib/wordbookUrl";
import { readChosenPack } from "@/server/chosenPack";
import { loadWeekSummary } from "@/server/data/weekSummary";
import { loadWordbookDetail, loadWordbookPage } from "@/server/wordbookPage";

export const metadata: Metadata = {
  title: strings.wordbook.pageTitle,
  // Account-only: kept out of search, but crawlable so the noindex is read.
  robots: { index: false },
};

/**
 * The Wordbook: the shell is static; the top bar and frame stream in once
 * the chosen pack and the account are read (ADR 0018), and the page the URL names streams in
 * behind them, so the router caches and prefetches pages by URL.
 */
export default function WordbookPage({ searchParams }: PageProps<"/wordbook">) {
  return (
    <Suspense fallback={<AreaFallback screen="wordbook" />}>
      <InScreen>
        <WordbookScreen>
          <Suspense fallback={<WordbookLoading />}>
            <Page searchParams={searchParams} />
          </Suspense>
        </WordbookScreen>
      </InScreen>
    </Suspense>
  );
}

async function Page({
  searchParams,
}: Pick<PageProps<"/wordbook">, "searchParams">) {
  const loaded = readWordbookUrl(await searchParams);
  const { query, open } = loaded;
  // Before a language is chosen the Wordbook, like the top bar, shows the default pack.
  const packId = shownPackId(await readChosenPack());
  // While the search or a filter is on, the browser filters the tab's whole
  // list (by its own clock, for When) and pages the matches itself.
  const whole = isFiltering(loaded.filters);
  // Null for a failed read (a guest never sees the Book), as is the summary.
  const [book, summary] = await Promise.all([
    readBook(packId, whole ? { ...query, page: 1 } : query, whole),
    readSummary(packId),
  ]);
  // Not awaited: the open row's details stream in after the list.
  const detail = open ? readDetail(packId, open) : null;

  return <Book loaded={loaded} book={book} detail={detail} summary={summary} />;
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

async function readSummary(packId: string) {
  try {
    return await loadWeekSummary(packId);
  } catch (error) {
    // The Wordbook shows without Stik's summary; the cause goes to the server log.
    console.error(error);

    return null;
  }
}

async function readDetail(...args: Parameters<typeof loadWordbookDetail>) {
  try {
    return await loadWordbookDetail(...args);
  } catch (error) {
    // The open row shows a dash for each stat it couldn't read; the cause goes to the server log.
    console.error(error);

    return null;
  }
}
