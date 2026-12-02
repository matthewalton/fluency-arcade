import type { Metadata } from "next";
import { Suspense } from "react";
import { Book, WordbookLoading, WordbookScreen } from "@/components/WordbookScreen";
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

async function Page({ searchParams }: Pick<PageProps<"/wordbook">, "searchParams">) {
  const { packId, query } = readWordbookUrl(await searchParams);
  // Null for a guest or a failed read; undefined while the URL names no pack yet.
  const book = packId ? await loadWordbookPage(packId, query).catch(() => null) : undefined;
  return <Book packId={packId} query={query} book={book} />;
}
