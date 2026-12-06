import type { LanguagePack } from "@fluency-arcade/core/packs/types";
import { createContext, useContext } from "react";

/** Who and which pack the Wordbook page streamed in from the server is for. */
export const BookContext = createContext<{
  pack: LanguagePack;
  userId: string;
} | null>(null);

export function useBook() {
  const book = useContext(BookContext);

  if (!book) {
    throw new Error(
      "A Wordbook page renders inside WordbookScreen, which gives it the pack and account.",
    );
  }

  return book;
}
