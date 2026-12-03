import { fill, strings } from "@/i18n/strings";

import { Button } from "../ui/Button";

import styles from "../game.module.css";
import w from "../wordbook.module.css";

const s = strings.wordbook;

/**
 * The page row under a tab's list: `<`, the page as "2 / 7", and `>`, named
 * by aria labels only. At either end its button is aria-disabled rather than
 * disabled, so keyboard focus stays on it; while a page loads, taps are
 * ignored.
 */
export function Pager({
  page,
  pageCount,
  busy,
  onTurn,
}: {
  page: number;
  pageCount: number;
  busy: boolean;
  onTurn: (page: number) => void;
}) {
  return (
    <div className={`${w.pager} ${busy ? w.pagerBusy : ""}`}>
      <Button
        className={`${w.plain} ${w.pageButton}`}
        aria-label={s.previousPage}
        aria-disabled={page === 1}
        onClick={() => onTurn(page - 1)}
      >
        {s.previous}
      </Button>
      {/* A status, so the new page is read out when it arrives while focus stays on the arrow. */}
      <span
        className={w.pageNumber}
        role="status"
        aria-label={fill(s.pageAria, { page, count: pageCount })}
      >
        <span aria-hidden="true">
          {fill(s.pageNumber, { page, count: pageCount })}
        </span>
        <span className={styles.srOnly}>
          {fill(s.pageAria, { page, count: pageCount })}
        </span>
      </span>
      <Button
        className={`${w.plain} ${w.pageButton}`}
        aria-label={s.nextPage}
        aria-disabled={page === pageCount}
        onClick={() => onTurn(page + 1)}
      >
        {s.next}
      </Button>
    </div>
  );
}
