import type { ReactNode } from "react";

import { AreaScreen } from "../hub/AreaScreen";
import { WordbookContents } from "./WordbookContents";

/**
 * `/wordbook`: the Wordbook, under the shared top bar; BACK goes to the hub. `children` is the page the URL names, a `Book` from the server.
 */
export function WordbookScreen({ children }: { children: ReactNode }) {
  return (
    <AreaScreen screen="wordbook">
      <WordbookContents>{children}</WordbookContents>
    </AreaScreen>
  );
}
