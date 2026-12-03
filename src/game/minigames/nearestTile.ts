/** A tile's place on screen, in pixels from the board's corner. */
interface TilePosition {
  x: number;
  y: number;
}

/** One step on screen, [x, y], each -1, 0 or 1. */
type Step = readonly [number, number];

const STEPS: Partial<Record<string, Step>> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
};

/** The step an arrow key moves by; undefined for any other key. */
export const arrowStep = (key: string): Step | undefined => STEPS[key];

/**
 * The tile an arrow key moves to: the nearest one in its direction among those still on the board.
 * Sideways moves skip tiles further above or below than beside, so a row change needs Up or Down.
 */
export function nearestTile<T extends TilePosition>(
  step: Step,
  here: TilePosition,
  others: readonly T[],
): T | undefined {
  const [sx, sy] = step;

  return others
    .map((tile) => ({ tile, dx: tile.x - here.x, dy: tile.y - here.y }))
    .filter(({ dx, dy }) =>
      sx !== 0
        ? Math.sign(dx) === sx && Math.abs(dy) < Math.abs(dx)
        : Math.sign(dy) === sy,
    )
    .sort((a, b) => Math.hypot(a.dx, a.dy) - Math.hypot(b.dx, b.dy))
    .at(0)?.tile;
}
