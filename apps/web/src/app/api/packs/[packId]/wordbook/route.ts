import { wordbookGet } from "@/features/wordbook/server/wordbookGet";
import { readWordbook } from "@/features/wordbook/server/wordbookRead";
import { currentUserId } from "@/server/auth";

/**
 * One page of a tab of the signed-in account's Wordbook in one pack, for the
 * mobile app: the same read as the web's `loadWordbook` server action. An
 * opened row's stats come from `words/[itemId]/stats`, the web's own route.
 */
export const GET = wordbookGet({ currentUserId, readWordbook });
