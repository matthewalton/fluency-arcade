import { revalidateTag } from "next/cache";

import { duelsPost } from "@/features/duel/server/duelsPost";
import { currentUserId } from "@/server/auth";
import { writeDuel } from "@/server/duelWrite";

/**
 * Record a finished or abandoned duel in the signed-in account's word
 * history, for the mobile app: the same write as the web's `recordDuel`
 * server action. What the web has cached of it expires at once.
 */
export const POST = duelsPost({
  currentUserId,
  writeDuel,
  expireTag: (tag) => {
    revalidateTag(tag, { expire: 0 });
  },
});
