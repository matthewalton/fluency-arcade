import { currentUserId } from "@/server/auth";
import { loadWordbookItem } from "@/server/data/wordbookDetail";
import { wordStatsGet } from "@/server/wordStatsGet";

/**
 * An opened Wordbook row's stats for the signed-in account, which the browser
 * fetches and keeps with TanStack Query: a route handler, so opening a row
 * doesn't render the page on the server again.
 */
export const GET = wordStatsGet({ currentUserId, loadWordbookItem });
