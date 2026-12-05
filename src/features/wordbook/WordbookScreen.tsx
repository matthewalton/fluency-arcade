import type { ReactNode } from "react";

import { AreaScreen } from "../hub/AreaScreen";
import { WordbookContents } from "./WordbookContents";

/**
 * `/wordbook`: the Wordbook, under the shared top bar; BACK goes to the hub.
 * `children` is the page the URL names, a `Book` from the server; `skeleton`
 * stands in for it until the pack's words have loaded.
 */
export function WordbookScreen({
  skeleton,
  children,
}: {
  skeleton: ReactNode;
  children: ReactNode;
}) {
  return (
    <AreaScreen screen="wordbook">
      <WordbookContents skeleton={skeleton}>{children}</WordbookContents>
    </AreaScreen>
  );
}
