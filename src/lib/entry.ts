/** The first screen at `/`: the language step, or straight to the hub. */
export type Entry = "language" | "hub";

/**
 * Which screen `/` opens on a fresh page load: the hub once the player has
 * picked a language before (choosing one always remembers it).
 */
export function entryFor(packStored: boolean): Entry {
  return packStored ? "hub" : "language";
}
