import { VERSUS_POSTS } from "@/features/versus/server/versusAppRoutes";

/** The app saw its match end, for the mobile app: the web's `sawMatchEnd` action. 204 once done. */
export const POST = VERSUS_POSTS.sawEnd;
