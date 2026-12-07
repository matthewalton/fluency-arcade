"use server";

import { updateTag } from "next/cache";

import { currentUserId } from "../../../server/auth";
import { GAUNTLET_TAG } from "./data/gauntlet";
import { writeGauntletRun } from "./gauntletWrite";

/**
 * Save a finished Gauntlet run to the signed-in account. Does nothing for a
 * guest or a run that fails the check; a run sent twice is kept once.
 */
export async function saveGauntletRun(input: unknown): Promise<void> {
  const userId = await currentUserId();

  if (userId && (await writeGauntletRun(userId, input))) {
    updateTag(GAUNTLET_TAG);
  }
}
