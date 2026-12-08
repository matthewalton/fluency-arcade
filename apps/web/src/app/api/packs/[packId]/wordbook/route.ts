import { wordbookGet } from "@/features/wordbook/server/wordbookGet";
import { readAppWordbook } from "@/features/wordbook/server/wordbookRead";
import { currentUserId } from "@/server/auth";

/**
 * The signed-in account's Wordbook in one pack, for the mobile app: every
 * item grouped by label, with FOCUS TODAY and PROGRESS (#600). An opened
 * row's stats come from `words/[itemId]/stats`, the web's own route.
 */
export const GET = wordbookGet({ currentUserId, readAppWordbook });
