/**
 * A pack's pixel flag (`meta.json` → `flag`): rectangles per colour on a
 * 24 × 16 grid (3:2), drawn on the language step's tiles as crisp SVG.
 */

/** The flag's grid, in pixels of the art. */
export const FLAG_GRID = { width: 24, height: 16 } as const;

/** One rectangle as `[x, y, width, height]` on the grid. */
type FlagRect = readonly [number, number, number, number];

/** True when the rectangle has a size and lies wholly on the grid. */
export const isOnFlagGrid = ([x, y, w, h]: FlagRect) =>
  x >= 0 &&
  y >= 0 &&
  w >= 1 &&
  h >= 1 &&
  x + w <= FLAG_GRID.width &&
  y + h <= FLAG_GRID.height;

/** The rectangles as one SVG path, a closed sub-path each. */
export const flagPath = (rects: readonly FlagRect[]) =>
  rects.map(([x, y, w, h]) => `M${x} ${y}h${w}v${h}h-${w}z`).join("");
