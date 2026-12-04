"use client";

import { useEffect, useRef } from "react";

import { focusAfterCardChange } from "@/features/single-player/singlePlayerCards";

/**
 * Focus follows the active card when it changes: from one minigame button in
 * the side column to the next, or onto the new card's PLAY when the focused
 * control left with the old card (`focusAfterCardChange`). Hand-rolled
 * because React has no way to move focus on a state change other than a ref
 * and an effect, and Radix's roving focus covers neither the carousel nor
 * PLAY. Returns the refs for the side column's buttons and PLAY.
 */
export function useCardFocus(activeIndex: number) {
  const listButtons = useRef<(HTMLButtonElement | null)[]>([]);
  const playButton = useRef<HTMLButtonElement>(null);
  // The card focus last followed; the first render moves no focus.
  const shownIndex = useRef(activeIndex);

  useEffect(() => {
    if (shownIndex.current === activeIndex) {
      return;
    }

    shownIndex.current = activeIndex;
    const move = focusAfterCardChange<Element>({
      focused: document.activeElement,
      list: listButtons.current,
      index: activeIndex,
      body: document.body,
    });

    if (move === "list") {
      listButtons.current[activeIndex]?.focus({ preventScroll: true });
    } else if (move === "play") {
      playButton.current?.focus({ preventScroll: true });
    }
  }, [activeIndex]);

  return { listButtons, playButton };
}
