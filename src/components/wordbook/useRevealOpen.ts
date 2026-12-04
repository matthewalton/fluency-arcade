import { useLayoutEffect, useRef } from "react";

import { revealRow } from "./revealRow";

import w from "../wordbook.module.css";

/**
 * An opened row grows inside the list's scroll box: if it won't fit where it
 * is, the list scrolls to show it, once, as it opens. Never again when the
 * drawer finishes opening or the stats land, so nothing moves under the
 * player's eyes. Put the ref on the row.
 */
export function useRevealOpen(open: boolean) {
  const ref = useRef<HTMLLIElement>(null);

  useLayoutEffect(() => {
    const row = ref.current;
    const list = row?.closest(`.${w.list}`);
    const details = row?.querySelector(`.${w.details}`);

    if (open && row && list && details) {
      revealRow(list, row, details);
    }
  }, [open]);

  return ref;
}
