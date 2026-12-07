import { duelsPost } from "@/features/duel/server/duelsPost";
import { currentUserId } from "@/server/auth";
import { writeDuel } from "@/server/duelWrite";

/**
 * Record a finished or abandoned duel in the signed-in account's word
 * history, for the mobile app: the same write as the web's `recordDuel`
 * server action. The web's copies of the account's data are private to each
 * browser's router, so nothing is expired here: the web shows the app's game
 * on its next load.
 */
export const POST = duelsPost({ currentUserId, writeDuel });
