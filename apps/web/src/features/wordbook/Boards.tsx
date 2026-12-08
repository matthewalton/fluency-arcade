import type { Label } from "@fluency-arcade/core/features/wordbook/itemLabel";
import type { WordbookBoards } from "@fluency-arcade/core/features/wordbook/wordbook";

import { FocusBoard } from "./FocusBoard";
import { ProgressBoard } from "./ProgressBoard";

import b from "./boards.module.css";

/**
 * FOCUS TODAY and PROGRESS over the list (round 52, option A): side by side
 * on a desktop, PROGRESS on the left as the board draws them; stacked on a
 * phone or tablet, FOCUS TODAY first, as it is first to read.
 */
export function Boards({
  counts,
  boards,
}: {
  /** The list's label counts. */
  counts: Record<Label, number>;
  boards: WordbookBoards;
}) {
  return (
    <div className={b.band}>
      <FocusBoard focus={boards.focus} weak={boards.weak} />
      <ProgressBoard counts={counts} weeks={boards.weeks} />
    </div>
  );
}
