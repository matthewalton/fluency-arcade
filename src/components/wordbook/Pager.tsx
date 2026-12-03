import { type MouseEvent, type RefObject, useEffect, useRef } from "react";

import { fill, strings } from "@/i18n/strings";

import { WordbookLink } from "./WordbookLink";

import styles from "../game.module.css";
import w from "../wordbook.module.css";

const s = strings.wordbook;

/**
 * The page row under a tab's list: `<`, the page as "2 / 7", and `>`, links
 * named by aria labels only. At either end the link is aria-disabled rather
 * than gone, so keyboard focus stays on it. ← → turn the page too, except
 * while typing, in the list (its rows' arrows) or in a menu or dialog.
 */
export function Pager({
  page,
  pageCount,
  busy,
  hrefOf,
  onTurn,
}: {
  page: number;
  pageCount: number;
  busy: boolean;
  hrefOf: (page: number) => string;
  onTurn: (e: MouseEvent, page: number) => void;
}) {
  const previous = useRef<HTMLAnchorElement>(null);
  const next = useRef<HTMLAnchorElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const link =
        e.key === "ArrowLeft" ? previous : e.key === "ArrowRight" ? next : null;

      if (
        !link ||
        e.defaultPrevented ||
        e.altKey ||
        e.ctrlKey ||
        e.metaKey ||
        (e.target instanceof Element &&
          e.target.closest(
            `input, textarea, select, [role="menu"], [role="dialog"], .${w.list}`,
          ))
      ) {
        return;
      }

      e.preventDefault();
      // The link's own press: a filtered list's page changes only the URL, and an end is aria-disabled.
      link.current?.click();
    };

    window.addEventListener("keydown", onKey);

    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const arrow = (
    ref: RefObject<HTMLAnchorElement | null>,
    to: number,
    label: string,
    text: string,
  ) => (
    <WordbookLink
      ref={ref}
      href={hrefOf(Math.min(Math.max(to, 1), pageCount))}
      className={`${w.plain} ${w.pageButton}`}
      aria-label={label}
      aria-disabled={to < 1 || to > pageCount}
      onClick={(e) => onTurn(e, to)}
    >
      {text}
    </WordbookLink>
  );

  return (
    <div className={`${w.pager} ${busy ? w.pagerBusy : ""}`}>
      {arrow(previous, page - 1, s.previousPage, s.previous)}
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
      {arrow(next, page + 1, s.nextPage, s.next)}
    </div>
  );
}
