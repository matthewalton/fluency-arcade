import type { Metadata } from "next";
import { WordbookScreen } from "@/components/WordbookScreen";
import { strings } from "@/i18n/strings";

export const metadata: Metadata = {
  title: strings.wordbook.pageTitle,
  // Account-only: kept out of search, but crawlable so the noindex is read.
  robots: { index: false },
};

/** Static like the hub: the session and the wordbook load in the browser. */
export default function WordbookPage() {
  return <WordbookScreen />;
}
