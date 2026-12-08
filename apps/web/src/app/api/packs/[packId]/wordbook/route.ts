import { wordbookGet } from "@/features/wordbook/server/wordbookGet";
import { readWordbook } from "@/features/wordbook/server/wordbookRead";
import { currentUserId } from "@/server/auth";

/**
 * One page of a tab of the signed-in account's Wordbook in one pack, for the
 * mobile app's MISSED and BEST tabs (the web's Wordbook groups items by
 * label instead, #590). An
 * opened row's stats come from `words/[itemId]/stats`, the web's own route.
 */
export const GET = wordbookGet({ currentUserId, readWordbook });
