/**
 * The cookie that holds the language pack the player picked (ADR 0011). The
 * server reads it to render every page in that pack; only `choosePack` in
 * `src/server/packChoice.ts` writes it.
 */
export const PACK_COOKIE = "wd-pack";

/** The pack a cookie or this browser's old storage names, if it is one of `packIds`; else null. */
export function knownPackId(
  value: string | null | undefined,
  packIds: readonly string[],
): string | null {
  return value != null && packIds.includes(value) ? value : null;
}
