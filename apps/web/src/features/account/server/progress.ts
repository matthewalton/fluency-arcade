"use server";

import { updateTag } from "next/cache";

import { currentUserId } from "../../../server/auth";
import { BESTS_TAG } from "../../../server/data/bests";
import { writeBest } from "./bestWrite";

/** Save a best score to the signed-in account. Does nothing for a guest. */
export async function saveAccountBest(entry: unknown): Promise<void> {
  const userId = await currentUserId();

  if (userId && (await writeBest(userId, entry))) {
    updateTag(BESTS_TAG);
  }
}
