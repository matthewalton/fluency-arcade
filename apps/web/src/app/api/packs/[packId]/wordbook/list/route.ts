import { wordbookListGet } from "@/features/wordbook/server/wordbookGet";
import { readWordbookList } from "@/features/wordbook/server/wordbookRead";
import { currentUserId } from "@/server/auth";

/**
 * A tab's whole list in the signed-in account's Wordbook in one pack, which
 * the mobile app searches and filters: the same read as the web's
 * `loadWordbookList` server action.
 */
export const GET = wordbookListGet({ currentUserId, readWordbookList });
