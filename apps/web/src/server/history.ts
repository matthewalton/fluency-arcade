"use server";

import { updateTag } from "next/cache";

import { currentUserId } from "./auth";
import { writeDuel } from "./duelWrite";

/**
 * Record a finished or abandoned duel in the signed-in account's word
 * history. Does nothing for a guest or for a duel that doesn't match the pack.
 */
export async function recordDuel(input: unknown): Promise<void> {
  const userId = await currentUserId();

  if (!userId) {
    return;
  }

  // This also clears the browser's cached pages: the Wordbook, and the hub's daily card after a run that counted.
  for (const tag of await writeDuel(userId, input)) {
    updateTag(tag);
  }
}
