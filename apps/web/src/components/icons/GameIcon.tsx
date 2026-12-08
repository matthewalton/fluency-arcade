import type { GamePick } from "@fluency-arcade/core/features/versus/gameCards";
import type { CSSProperties } from "react";

/**
 * Each Versus game card's pixel icon (round 37, VsPickD): a viewBox in icon
 * pixels, the main shape, and a second shape in the accent colour (or, with
 * `hole`, cut out in the card's colour).
 */
const ICONS: Record<
  GamePick,
  { w: number; h: number; d: string; d2: string; hole?: true }
> = {
  "word-strike": {
    w: 5,
    h: 8,
    d: "M2 0h3v1h-3zM1 1h3v1h-3zM0 2h3v1h-3zM0 3h5v1h-5zM2 4h3v1h-3zM1 5h3v1h-3zM1 6h2v1h-2zM0 7h2v1h-2z",
    d2: "",
  },
  "gap-guard": {
    w: 7,
    h: 8,
    d: "M0 0h7v4h-1v1h-1v1h-1v1h-1v-1h-1v-1h-1v-1h-1z",
    d2: "M3 1h1v3h-1z",
    hole: true,
  },
  "multiple-choice": {
    w: 7,
    h: 7,
    d: "M0 0h3v3h-3zM0 4h3v3h-3zM4 4h3v3h-3z",
    d2: "M4 0h3v3h-3z",
  },
  "sentence-building": {
    w: 7,
    h: 7,
    d: "M0 0h4v2h-4zM5 0h2v2h-2zM0 3h2v2h-2zM3 3h4v2h-4z",
    d2: "M0 6h7v1h-7z",
  },
  "matching-pairs": {
    w: 8,
    h: 7,
    d: "M0 0h3v3h-3zM0 4h3v3h-3zM5 4h3v3h-3z",
    d2: "M5 0h3v3h-3zM3 1h2v1h-2z",
  },
  // Lines of text, the caret after the one being typed.
  "typing-race": {
    w: 8,
    h: 7,
    d: "M0 0h8v1h-8zM0 3h4v1h-4zM0 6h8v1h-8z",
    d2: "M5 2h1v3h-1z",
  },
  listening: {
    w: 8,
    h: 7,
    d: "M0 2h2v3h-2zM2 1h1v5h-1zM3 0h1v7h-1z",
    d2: "M5 2h1v3h-1zM6 0h1v1h-1zM7 1h1v5h-1zM6 6h1v1h-1z",
  },
  random: {
    w: 7,
    h: 7,
    d: "M0 0h7v7h-7z",
    d2: "M1 1h1v1h-1zM5 1h1v1h-1zM3 3h1v1h-1zM1 5h1v1h-1zM5 5h1v1h-1z",
    hole: true,
  },
};

/** A game card's icon; sized by `--icon-px` (one icon pixel) from the card's CSS, coloured by `currentColor`, `--icon-accent` and `--icon-hole`. */
export function GameIcon({
  pick,
  className,
}: {
  pick: GamePick;
  className?: string;
}) {
  const { w, h, d, d2, hole } = ICONS[pick];

  return (
    <svg
      className={className}
      style={{ "--w": w, "--h": h } as CSSProperties}
      viewBox={`0 0 ${String(w)} ${String(h)}`}
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      <path fill="currentColor" d={d} />
      {d2 && (
        <path fill={hole ? "var(--icon-hole)" : "var(--icon-accent)"} d={d2} />
      )}
    </svg>
  );
}
