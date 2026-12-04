"use client";

import { useSyncExternalStore } from "react";

/**
 * The part of the page the player can see, in CSS pixels: the visual
 * viewport, which shrinks when a phone's keyboard opens. iOS Safari keeps the
 * layout viewport (and `100dvh`) at full height under the keyboard, ignores
 * `interactive-widget`, and can pan the visible part down to the answer input,
 * so the duel pins itself to this height and top instead.
 */
type VisibleArea = { height: number; top: number };

type ViewportLike = Pick<VisualViewport, "height" | "offsetTop" | "scale">;

/** Within this of 1, the page isn't pinch-zoomed (iOS reports 1.0000001). */
const UNZOOMED = 0.01;

/**
 * The visible area is at least this much shorter than the layout viewport
 * while the keyboard is open: more than Safari's toolbars, less than any
 * phone keyboard.
 */
const KEYBOARD_MIN = 150;

/**
 * Pinch-zoom shrinks and pans the visual viewport too: times its scale, only
 * the keyboard counts for the height, and a zoomed page stays at the top so
 * the player can pan around it. The page follows the visual viewport's top
 * only while the keyboard is open: otherwise a nonzero top is Safari
 * rubber-banding at the end of a scroll (the game over's review list), and
 * following it would move the page against the finger.
 */
export function visibleArea(
  vv: ViewportLike,
  layoutHeight: number,
): VisibleArea {
  const height = Math.round(vv.height * vv.scale);
  const zoomed = Math.abs(vv.scale - 1) > UNZOOMED;
  const keyboardOpen = layoutHeight - height >= KEYBOARD_MIN;

  return {
    height,
    top: keyboardOpen && !zoomed ? Math.max(0, Math.round(vv.offsetTop)) : 0,
  };
}

function subscribe(onChange: () => void) {
  const vv = window.visualViewport;

  if (!vv) {
    return () => {};
  }

  vv.addEventListener("resize", onChange);
  vv.addEventListener("scroll", onChange);

  return () => {
    vv.removeEventListener("resize", onChange);
    vv.removeEventListener("scroll", onChange);
  };
}

const read = () => {
  const vv = window.visualViewport;

  return vv ? visibleArea(vv, document.documentElement.clientHeight) : null;
};

/** `null` means not known: on the server, or in a browser without `visualViewport`. */
export function useViewportHeight(): VisibleArea | null {
  // Two numbers, not one object: a snapshot has to stay equal between reads.
  const height = useSyncExternalStore(
    subscribe,
    () => read()?.height ?? null,
    () => null,
  );
  const top = useSyncExternalStore(
    subscribe,
    () => read()?.top ?? 0,
    () => 0,
  );

  return height == null ? null : { height, top };
}

/**
 * The page style that hands the visible area to CSS as `--vvh` and `--vvtop`
 * (see `.page` in game.module.css).
 */
export function viewportVars(area: VisibleArea | null): {
  "--vvh"?: string;
  "--vvtop"?: string;
} {
  return area == null
    ? {}
    : { "--vvh": `${area.height}px`, "--vvtop": `${area.top}px` };
}
