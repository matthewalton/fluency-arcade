/** The first screen at `/`: the language step, or straight to the hub. */
export type Entry = "language" | "hub";

/**
 * Which screen `/` opens on a fresh page load: the hub once the player has
 * picked a language before (choosing one always remembers it).
 */
export function entryFor(packStored: boolean): Entry {
  return packStored ? "hub" : "language";
}

/**
 * The tile selected on the language step: the player's own pick, else the
 * chosen pack, which is only the stored language once the browser has hydrated.
 */
export function selectedPack(picked: string | null, chosen: string): string {
  return picked ?? chosen;
}
