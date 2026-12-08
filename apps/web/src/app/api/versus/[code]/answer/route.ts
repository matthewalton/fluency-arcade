import { VERSUS_POSTS } from "@/features/versus/server/versusAppRoutes";

/** One answer to a round, for the mobile app: the web's `answerRound` action. The body is `{ n, given }`. */
export const POST = VERSUS_POSTS.answer;
