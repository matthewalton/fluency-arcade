import { type KeyboardEvent, useEffect, useRef } from "react";

import type { ControlsProps, MatchBoard } from "../types";
import { arrowStep, nearestTile } from "./nearestTile";

/** Focuses the first tile still on the board that can be picked. */
const focusFirst = (grid: HTMLDivElement | null) =>
  grid
    ?.querySelector<HTMLButtonElement>("button:not([aria-disabled])")
    ?.focus({ preventScroll: true });

/**
 * Keeps keyboard focus on a Matching pairs board: back on the board when a new one is dealt or a right
 * pair leaves with the focused tile, and moved between tiles by the arrow keys.
 * Hand-rolled because Radix's roving focus moves along one line only; the board moves in two
 * directions by where tiles sit on screen, and tiles leave mid-round.
 */
export function useTileFocus(
  phase: ControlsProps["phase"],
  tiles: MatchBoard["tiles"] | undefined,
  animating: ControlsProps["animating"],
) {
  const gridRef = useRef<HTMLDivElement>(null);

  // Tiles stay focusable (aria-disabled) between rounds, so focus isn't dropped to the page; picks are guarded instead.
  // A new board while playing: if focus has left the grid, it goes back to the first tile on the board.
  useEffect(() => {
    if (
      phase === "playing" &&
      !gridRef.current?.contains(document.activeElement)
    ) {
      focusFirst(gridRef.current);
    }
  }, [phase, tiles]);
  // A right pair leaving can take the focused tile with it; focus elsewhere is left alone.
  useEffect(() => {
    if (phase === "playing" && document.activeElement === document.body) {
      focusFirst(gridRef.current);
    }
  }, [phase, animating]);

  // Arrow keys move between the tiles still on the board, by the grid as laid out.
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const step = arrowStep(e.key);

    if (!step) {
      return;
    }

    const buttons = [
      ...e.currentTarget.querySelectorAll<HTMLButtonElement>("button"),
    ];
    const here = buttons.find((b) => b === document.activeElement);

    if (!here) {
      return;
    }

    e.preventDefault();
    const at = (b: HTMLButtonElement) => ({
      b,
      x: b.offsetLeft,
      y: b.offsetTop,
    });

    nearestTile(
      step,
      at(here),
      buttons.filter((b) => b !== here).map(at),
    )?.b.focus();
  };

  return { gridRef, onKeyDown };
}
