"use server";

import { LABELS } from "@fluency-arcade/core/features/wordbook/itemLabel";
import type { GroupedEntry } from "@fluency-arcade/core/features/wordbook/wordbook";
import { isPackId } from "@fluency-arcade/core/packs/index";

import { currentUserId } from "../../../server/auth";
import { readWordbookGroups } from "./wordbookGroups";

/**
 * Every item in the signed-in account's Wordbook for one pack, in group
 * order (`readWordbookGroups`), for the Anki export, which loads it only on
 * tap. Null for a guest or a pack the server doesn't know.
 */
export async function loadWordbookAll(
  packId: unknown,
): Promise<GroupedEntry[] | null> {
  const userId = await currentUserId();

  if (!userId || !isPackId(packId)) {
    return null;
  }

  const { groups } = await readWordbookGroups(userId, packId, "all");

  return LABELS.flatMap((label) => groups[label]);
}
