import { cacheLife, cacheTag } from "next/cache";

import { readArenaStanding } from "../arenaRatings";

import "server-only";

/** The tag on an account's cached Arena rating; a match's end updates it. */
export const ARENA_TAG = "arena";

/**
 * An account's Arena rating in a pack, for the Multiplayer page's Arena door:
 * private, kept until a match's end updates `ARENA_TAG`. Null when it
 * couldn't be read, so the door shows no number rather than a wrong one.
 */
export async function loadArenaRating(
  userId: string,
  packId: string,
): Promise<number | null> {
  "use cache: private";
  cacheLife("minutes");
  cacheTag(ARENA_TAG);

  try {
    return (await readArenaStanding(userId, packId)).rating;
  } catch (error) {
    // The door shows no rating; the cause goes to the server log.
    console.error(error);

    return null;
  }
}
