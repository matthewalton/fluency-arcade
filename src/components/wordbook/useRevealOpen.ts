import { type AnimationEvent, useEffect, useRef } from "react";

import w from "../wordbook.module.css";

/**
 * An opened row grows inside the list's scroll box: it scrolls into view if
 * its stats land out of sight. At once, where its drawer doesn't open in
 * steps (reduced motion), and again once the drawer has. Spread on the row.
 */
export function useRevealOpen(open: boolean) {
  const ref = useRef<HTMLLIElement>(null);

  useEffect(() => {
    if (open) {
      ref.current?.scrollIntoView({ block: "nearest" });
    }
  }, [open]);

  return {
    ref,
    onAnimationEnd: (e: AnimationEvent) => {
      if (
        open &&
        e.target instanceof Element &&
        e.target.classList.contains(w.drawer)
      ) {
        ref.current?.scrollIntoView({ block: "nearest" });
      }
    },
  };
}
