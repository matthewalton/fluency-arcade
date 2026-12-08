import { findPost } from "@/features/versus/server/versusAccountRoutes";
import { findOpponent } from "@/features/versus/server/versusSearch";
import { currentUserId } from "@/server/auth";

/** FIND OPPONENT, for the mobile app: the web's `findOpponent` action. The body is the search's settings; the answer is the code and the seat token, or null. */
export const POST = findPost({ currentUserId, findOpponent });
