import { VERSUS_POSTS } from "@/features/versus/server/versusAppRoutes";

/** CREATE ROOM, for the mobile app: the web's `createRoom` action. The body is the room's settings; the answer is the code and the seat token, or null. */
export const POST = VERSUS_POSTS.create;
