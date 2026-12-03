import type { Metadata } from "next";
import { Suspense } from "react";

import { Book } from "@/components/wordbook/Book";
import { WordbookLoading } from "@/components/wordbook/Messages";
import { WordbookScreen } from "@/components/wordbook/WordbookScreen";
import { strings } from "@/i18n/strings";
import { readWordbookUrl } from "@/lib/wordbookUrl";
import { loadWordbookPage } from "@/server/wordbookPage";

export const metadata: Metadata = {
  title: strings.wordbook.pageTitle,
  // Account-only: kept out of search, but crawlable so the noindex is read.
  robots: { index: false },
};

/**
 * The Wordbook: the shell (top bar, frame) is static; the page the URL names
 * streams in behind it, so the router caches and prefetches pages by URL.
 */
export default function WordbookPage({ searchParams }: PageProps<"/wordbook">) {
  return (
    <WordbookScreen>
      <Suspense fallback={<WordbookLoading />}>
        <Page searchParams={searchParams} />
      </Suspense>
    </WordbookScreen>
  );
}

async function Page({
  searchParams,
}: Pick<PageProps<"/wordbook">, "searchParams">) {
  const { packId, query } = readWordbookUrl(await searchParams);
  // Null for a failed read (a guest never sees the Book); undefined while the URL names no pack yet.
  const book = packId ? await readBook(packId, query) : undefined;

  return <Book packId={packId} query={query} book={book} />;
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
