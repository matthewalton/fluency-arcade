import type { TileSide } from "../../matchBoard.ts";

/** A tile picked first, waiting for its other half. */
export interface PickedTile {
  itemId: string;
  side: TileSide;
}

/** What a click on a free tile does: change the picked tile, or pair it with the one already picked. */
type PickResult =
  | { kind: "pick"; picked: PickedTile | null }
  | { kind: "pair"; wordItem: string; meaningItem: string };

export const tileId = (itemId: string, side: TileSide) => `${itemId}:${side}`;

export function pickTile(
  selected: PickedTile | null,
  itemId: string,
  side: TileSide,
): PickResult {
  if (!selected || selected.side === side) {
    return {
      kind: "pick",
      picked: selected?.itemId === itemId ? null : { itemId, side },
    };
  }

  return side === "word"
    ? { kind: "pair", wordItem: itemId, meaningItem: selected.itemId }
    : { kind: "pair", wordItem: selected.itemId, meaningItem: itemId };
}
