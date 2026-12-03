"use server";

import { z } from "zod";

import { readWordNotes } from "./data/notes";

const itemIdSchema = z.string().min(1).max(100);

/**
 * The word note for the item game over's coach names, for guests and
 * accounts alike: notes are pack content, not account data. Null for an item
 * with no note, a pack with none, or input that isn't a pack and an item id.
 */
export async function loadWordNote(
  packId: unknown,
  itemId: unknown,
): Promise<string | null> {
  const id = itemIdSchema.safeParse(itemId);

  if (typeof packId !== "string" || !id.success) {
    return null;
  }

  return (await readWordNotes(packId)).get(id.data) ?? null;
}
